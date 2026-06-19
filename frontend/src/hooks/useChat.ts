"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { chatApi } from "@/lib/api";
import { AskPayload } from "@/types";
import toast from "react-hot-toast";

export function useChat(sessionId?: string) {
  const queryClient = useQueryClient();

  const useSessionsQuery = () =>
    useQuery({
      queryKey: ["chat-sessions"],
      queryFn: chatApi.getSessions,
    });

  const useSessionQuery = (id?: string) =>
    useQuery({
      queryKey: ["chat-session", id],
      queryFn: () => chatApi.getSession(id!),
      enabled: !!id,
    });

  const useMessagesQuery = (id?: string) =>
    useQuery({
      queryKey: ["chat-messages", id],
      queryFn: () => chatApi.getMessages(id!),
      enabled: !!id,
    });

  const useCreateSessionMutation = () =>
    useMutation({
      mutationFn: chatApi.createSession,
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["chat-sessions"] });
      },
    });

  const useDeleteSessionMutation = () =>
    useMutation({
      mutationFn: chatApi.deleteSession,
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["chat-sessions"] });
        toast.success("Chat session deleted");
      },
    });

  const useAskMutation = () =>
    useMutation({
      mutationFn: chatApi.ask,
      onSuccess: (data) => {
        queryClient.invalidateQueries({ queryKey: ["chat-messages", data.sessionId] });
        queryClient.invalidateQueries({ queryKey: ["chat-sessions"] });
      },
      onError: (err: any) => {
        toast.error(err?.response?.data?.message || "Failed to get response");
      },
    });

  return {
    useSessionsQuery,
    useSessionQuery,
    useMessagesQuery,
    useCreateSessionMutation,
    useDeleteSessionMutation,
    useAskMutation,
  };
}
