"""Serializers for chat app."""
from rest_framework import serializers
from .models import ChatHistory, ChatSession


class ChatHistorySerializer(serializers.ModelSerializer):
    """Serializer for chat history entries."""

    class Meta:
        model = ChatHistory
        fields = ['id', 'message', 'response', 'model_used', 'timestamp']
        read_only_fields = ['id', 'response', 'model_used', 'timestamp']


class ChatSendSerializer(serializers.Serializer):
    """Serializer for sending a chat message."""
    message = serializers.CharField(max_length=2000)
    session_id = serializers.IntegerField(required=False, allow_null=True)


class ChatSessionSerializer(serializers.ModelSerializer):
    """Serializer for chat sessions."""
    message_count = serializers.SerializerMethodField()
    last_message = serializers.SerializerMethodField()

    class Meta:
        model = ChatSession
        fields = ['id', 'title', 'message_count', 'last_message', 'created_at', 'updated_at']

    def get_message_count(self, obj):
        return obj.messages.count()

    def get_last_message(self, obj):
        last = obj.messages.last()
        return last.message[:80] if last else ''
