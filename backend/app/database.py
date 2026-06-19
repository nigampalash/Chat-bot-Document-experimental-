import os
import json
import logging
import asyncio
from datetime import datetime
import uuid
import re
from uuid import UUID

logger = logging.getLogger(__name__)

DB_FILE_PATH = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "db.json")

ISO_DATE_REGEX = re.compile(r'^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?$')

def json_serial(obj):
    if isinstance(obj, datetime):
        return obj.isoformat()
    raise TypeError(f"Type {type(obj)} not serializable")

def parse_iso_datetimes(val):
    if isinstance(val, str) and ISO_DATE_REGEX.match(val):
        try:
            return datetime.fromisoformat(val.replace('Z', '+00:00'))
        except ValueError:
            return val
    elif isinstance(val, dict):
        return {k: parse_iso_datetimes(v) for k, v in val.items()}
    elif isinstance(val, list):
        return [parse_iso_datetimes(v) for v in val]
    return val

# We create the lock lazily to avoid issues with event loop not being ready
_db_lock = None

def get_db_lock():
    global _db_lock
    if _db_lock is None:
        _db_lock = asyncio.Lock()
    return _db_lock

class JSONCursor:
    def __init__(self, collection, filter_query=None):
        self.collection = collection
        self.filter_query = filter_query
        self._sort_spec = None
        self._limit_val = None

    def sort(self, key, direction=1):
        if isinstance(key, list):
            self._sort_spec = key
        else:
            self._sort_spec = [(key, direction)]
        return self

    def limit(self, val):
        self._limit_val = val
        return self

    async def _get_matched_docs(self):
        data = await self.collection._read_data()
        docs = data.get(self.collection.name, [])
        matched = []
        for doc in docs:
            if self.collection._match(doc, self.filter_query):
                matched.append(doc.copy())

        if self._sort_spec:
            for key, direction in reversed(self._sort_spec):
                reverse = (direction == -1)
                def sort_key(d, k=key):
                    v = d.get(k)
                    if v is None:
                        return ""
                    if isinstance(v, datetime):
                        return v.isoformat()
                    return str(v)
                matched.sort(key=sort_key, reverse=reverse)

        if self._limit_val is not None:
            matched = matched[:self._limit_val]

        return matched

    async def to_list(self, length=None):
        docs = await self._get_matched_docs()
        if length is not None:
            return docs[:length]
        return docs

    def __aiter__(self):
        self._iterator = None
        return self

    async def __anext__(self):
        if self._iterator is None:
            docs = await self._get_matched_docs()
            self._iterator = iter(docs)
        try:
            return next(self._iterator)
        except StopIteration:
            raise StopAsyncIteration

class JSONCollection:
    def __init__(self, db, name):
        self.db = db
        self.name = name

    async def _read_data(self):
        return await self.db._read_data()

    async def _write_data(self, data):
        await self.db._write_data(data)

    async def find_one(self, filter_query):
        data = await self._read_data()
        docs = data.get(self.name, [])
        for doc in docs:
            if self._match(doc, filter_query):
                return doc.copy()
        return None

    async def insert_one(self, doc):
        doc = doc.copy()
        if "_id" not in doc:
            doc["_id"] = str(uuid.uuid4())
        elif isinstance(doc["_id"], UUID):
            doc["_id"] = str(doc["_id"])

        async with get_db_lock():
            data = await self.db._read_data_no_lock()
            if self.name not in data:
                data[self.name] = []
            data[self.name].append(doc)
            await self.db._write_data_no_lock(data)
        return doc

    async def update_one(self, filter_query, update_query):
        async with get_db_lock():
            data = await self.db._read_data_no_lock()
            docs = data.get(self.name, [])
            updated = False
            for doc in docs:
                if self._match(doc, filter_query):
                    if "$set" in update_query:
                        for k, v in update_query["$set"].items():
                            if isinstance(v, datetime):
                                doc[k] = v.isoformat()
                            else:
                                doc[k] = v
                    updated = True
                    break
            if updated:
                await self.db._write_data_no_lock(data)
        return updated

    async def delete_one(self, filter_query):
        async with get_db_lock():
            data = await self.db._read_data_no_lock()
            docs = data.get(self.name, [])
            deleted = False
            for idx, doc in enumerate(docs):
                if self._match(doc, filter_query):
                    docs.pop(idx)
                    deleted = True
                    break
            if deleted:
                await self.db._write_data_no_lock(data)
        return deleted

    async def delete_many(self, filter_query):
        async with get_db_lock():
            data = await self.db._read_data_no_lock()
            docs = data.get(self.name, [])
            new_docs = [doc for doc in docs if not self._match(doc, filter_query)]
            deleted_count = len(docs) - len(new_docs)
            data[self.name] = new_docs
            if deleted_count > 0:
                await self.db._write_data_no_lock(data)
        return deleted_count

    def find(self, filter_query=None):
        return JSONCursor(self, filter_query)

    async def count_documents(self, filter_query):
        data = await self._read_data()
        docs = data.get(self.name, [])
        count = 0
        for doc in docs:
            if self._match(doc, filter_query):
                count += 1
        return count

    async def create_index(self, *args, **kwargs):
        pass

    def _match(self, doc, query):
        if not query:
            return True
        for k, v in query.items():
            doc_val = doc.get(k)
            if k == "_id" or k == "id":
                if str(doc_val) != str(v):
                    return False
            elif isinstance(v, dict):
                for op, val in v.items():
                    if op == "$in":
                        val_strs = [str(x) for x in val]
                        if str(doc_val) not in val_strs and doc_val not in val:
                            return False
                    elif op == "$gt":
                        if doc_val is None or not (doc_val > val):
                            return False
                    elif op == "$gte":
                        if doc_val is None or not (doc_val >= val):
                            return False
                    elif op == "$lt":
                        if doc_val is None or not (doc_val < val):
                            return False
                    elif op == "$lte":
                        if doc_val is None or not (doc_val <= val):
                            return False
                    elif op == "$ne":
                        if doc_val == val:
                            return False
            else:
                if str(doc_val) != str(v) and doc_val != v:
                    return False
        return True

    def aggregate(self, pipeline):
        return AggregateCursor(self, pipeline)

class AggregateCursor:
    def __init__(self, collection, pipeline):
        self.collection = collection
        self.pipeline = pipeline

    async def _execute(self):
        data = await self.collection._read_data()
        docs = [d.copy() for d in data.get(self.collection.name, [])]

        for stage in self.pipeline:
            if "$match" in stage:
                docs = [d for d in docs if self.collection._match(d, stage["$match"])]
            elif "$lookup" in stage:
                lookup = stage["$lookup"]
                from_col = lookup["from"]
                local_field = lookup["localField"]
                foreign_field = lookup["foreignField"]
                as_field = lookup["as"]

                target_docs = data.get(from_col, [])
                for doc in docs:
                    l_val = doc.get(local_field)
                    matches = []
                    for t_doc in target_docs:
                        t_val = t_doc.get(foreign_field)
                        if str(l_val) == str(t_val):
                            matches.append(t_doc.copy())
                    doc[as_field] = matches
            elif "$unwind" in stage:
                unwind_field = stage["$unwind"]
                if unwind_field.startswith("$"):
                    unwind_field = unwind_field[1:]

                unwound_docs = []
                for doc in docs:
                    val = doc.get(unwind_field)
                    if isinstance(val, list):
                        for item in val:
                            new_doc = doc.copy()
                            new_doc[unwind_field] = item
                            unwound_docs.append(new_doc)
                    elif val is not None:
                        unwound_docs.append(doc)
                docs = unwound_docs
            elif "$sort" in stage:
                sort_spec = stage["$sort"]
                for key, direction in reversed(list(sort_spec.items())):
                    reverse = (direction == -1)
                    def sort_key(d, k=key):
                        v = d.get(k)
                        if v is None:
                            return ""
                        if isinstance(v, datetime):
                            return v.isoformat()
                        return str(v)
                    docs.sort(key=sort_key, reverse=reverse)
            elif "$project" in stage:
                project_spec = stage["$project"]
                projected_docs = []
                for doc in docs:
                    new_doc = {}
                    for k, v in project_spec.items():
                        if v == 1:
                            new_doc[k] = doc.get(k)
                        elif isinstance(v, dict) and "$dateToString" in v:
                            dts = v["$dateToString"]
                            date_expr = dts["date"]
                            if date_expr.startswith("$"):
                                date_val = doc.get(date_expr[1:])
                            else:
                                date_val = date_expr
                            fmt = dts.get("format", "%Y-%m-%d")
                            if isinstance(date_val, datetime):
                                py_fmt = fmt.replace("%Y", "%Y").replace("%m", "%m").replace("%d", "%d")
                                new_doc[k] = date_val.strftime(py_fmt)
                            else:
                                new_doc[k] = str(date_val)
                        elif isinstance(v, str) and v.startswith("$"):
                            new_doc[k] = doc.get(v[1:])
                        else:
                            new_doc[k] = v
                    projected_docs.append(new_doc)
                docs = projected_docs
            elif "$group" in stage:
                group_spec = stage["$group"]
                id_expr = group_spec["_id"]

                groups = {}
                for doc in docs:
                    if id_expr is None:
                        group_key = None
                    elif isinstance(id_expr, str) and id_expr.startswith("$"):
                        group_key = doc.get(id_expr[1:])
                    else:
                        group_key = id_expr

                    if group_key not in groups:
                        groups[group_key] = []
                    groups[group_key].append(doc)

                grouped_docs = []
                for group_key, grp_docs in groups.items():
                    new_doc = {"_id": group_key}
                    for k, v in group_spec.items():
                        if k == "_id":
                            continue
                        if isinstance(v, dict):
                            if "$sum" in v:
                                sum_expr = v["$sum"]
                                if isinstance(sum_expr, (int, float)):
                                    new_doc[k] = sum_expr * len(grp_docs)
                                elif isinstance(sum_expr, str) and sum_expr.startswith("$"):
                                    field = sum_expr[1:]
                                    new_doc[k] = sum(doc.get(field, 0) or 0 for doc in grp_docs)
                            elif "$avg" in v:
                                avg_expr = v["$avg"]
                                if isinstance(avg_expr, str) and avg_expr.startswith("$"):
                                    field = avg_expr[1:]
                                    vals = [doc.get(field, 0) or 0 for doc in grp_docs]
                                    new_doc[k] = sum(vals) / len(vals) if vals else 0
                            elif "$first" in v:
                                first_expr = v["$first"]
                                if isinstance(first_expr, str) and first_expr.startswith("$"):
                                    field = first_expr[1:]
                                    new_doc[k] = grp_docs[0].get(field) if grp_docs else None
                        else:
                            new_doc[k] = v
                    grouped_docs.append(new_doc)
                docs = grouped_docs
        return docs

    async def to_list(self, length=None):
        docs = await self._execute()
        if length is not None:
            return docs[:length]
        return docs

    def __aiter__(self):
        self._iterator = None
        return self

    async def __anext__(self):
        if self._iterator is None:
            docs = await self._execute()
            self._iterator = iter(docs)
        try:
            return next(self._iterator)
        except StopIteration:
            raise StopAsyncIteration

    def _match(self, doc, query):
        if not query:
            return True
        for k, v in query.items():
            doc_val = doc.get(k)
            if k == "_id" or k == "id":
                if str(doc_val) != str(v):
                    return False
            elif isinstance(v, dict):
                for op, val in v.items():
                    if op == "$in":
                        if doc_val not in val:
                            return False
                    elif op == "$gt":
                        if doc_val is None or not (doc_val > val):
                            return False
                    elif op == "$gte":
                        if doc_val is None or not (doc_val >= val):
                            return False
                    elif op == "$lt":
                        if doc_val is None or not (doc_val < val):
                            return False
                    elif op == "$lte":
                        if doc_val is None or not (doc_val <= val):
                            return False
                    elif op == "$ne":
                        if doc_val == val:
                            return False
            else:
                if doc_val != v:
                    return False
        return True

class JSONDatabase:
    def __init__(self, file_path):
        self.file_path = file_path

    def _read_file_sync(self):
        """Synchronous file read (used inside lock)."""
        if not os.path.exists(self.file_path):
            return {}
        try:
            with open(self.file_path, "r", encoding="utf-8") as f:
                content = f.read()
                if not content.strip():
                    return {}
                return json.loads(content, object_hook=parse_iso_datetimes)
        except Exception as e:
            logger.error(f"Error reading local database: {e}")
            return {}

    def _write_file_sync(self, data):
        """Synchronous file write (used inside lock)."""
        try:
            dir_path = os.path.dirname(self.file_path)
            if dir_path:
                os.makedirs(dir_path, exist_ok=True)
            with open(self.file_path, "w", encoding="utf-8") as f:
                json.dump(data, f, default=json_serial, indent=2)
        except Exception as e:
            logger.error(f"Error writing local database: {e}")

    async def _read_data(self):
        """Read data with lock (for read-only operations)."""
        async with get_db_lock():
            return self._read_file_sync()

    async def _read_data_no_lock(self):
        """Read data without lock (caller must hold the lock)."""
        return self._read_file_sync()

    async def _write_data(self, data):
        """Write data with lock."""
        async with get_db_lock():
            self._write_file_sync(data)

    async def _write_data_no_lock(self, data):
        """Write data without lock (caller must hold the lock)."""
        self._write_file_sync(data)

    def __getattr__(self, name):
        return JSONCollection(self, name)

    async def command(self, cmd_name):
        if cmd_name == "ping":
            return {"ok": 1}
        raise NotImplementedError(f"Command {cmd_name} not implemented in mock database.")

# Singleton database instance
_db_instance = None

def get_db():
    global _db_instance
    if _db_instance is None:
        _db_instance = JSONDatabase(DB_FILE_PATH)
    return _db_instance

async def init_db():
    """Verify local database file exists and is writable."""
    db = get_db()
    # Ping
    await db.command("ping")
    logger.info("Successfully initialized local JSON database client.")
