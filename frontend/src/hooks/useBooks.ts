"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { booksApi } from "@/lib/api";
import { UploadBookPayload } from "@/types";
import toast from "react-hot-toast";

export function useBooks() {
  const queryClient = useQueryClient();

  const useBooksQuery = () =>
    useQuery({
      queryKey: ["books"],
      queryFn: booksApi.list,
    });

  const useBookQuery = (bookId: string) =>
    useQuery({
      queryKey: ["book", bookId],
      queryFn: () => booksApi.get(bookId),
      enabled: !!bookId,
    });

  const useUploadBookMutation = () =>
    useMutation({
      mutationFn: (payload: UploadBookPayload & { onProgress?: (p: number) => void }) =>
        booksApi.upload(payload, payload.onProgress),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["books"] });
        toast.success("Book uploaded successfully!");
      },
      onError: (err: any) => {
        toast.error(err?.response?.data?.message || "Failed to upload book");
      },
    });

  const useDeleteBookMutation = () =>
    useMutation({
      mutationFn: booksApi.delete,
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["books"] });
        toast.success("Book deleted successfully!");
      },
      onError: (err: any) => {
        toast.error(err?.response?.data?.message || "Failed to delete book");
      },
    });

  const useUpdateProgressMutation = () =>
    useMutation({
      mutationFn: ({
        bookId,
        currentPage,
        readingTimeMinutes,
      }: {
        bookId: string;
        currentPage: number;
        readingTimeMinutes?: number;
      }) => booksApi.updateProgress(bookId, { currentPage, readingTimeMinutes }),
      onSuccess: (_, variables) => {
        queryClient.invalidateQueries({ queryKey: ["book", variables.bookId] });
        queryClient.invalidateQueries({ queryKey: ["books"] });
      },
    });

  return {
    useBooksQuery,
    useBookQuery,
    useUploadBookMutation,
    useDeleteBookMutation,
    useUpdateProgressMutation,
  };
}
