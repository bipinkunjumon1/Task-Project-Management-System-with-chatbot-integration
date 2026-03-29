"""Admin for chat app."""
from django.contrib import admin
from .models import ChatHistory, ChatSession


@admin.register(ChatSession)
class ChatSessionAdmin(admin.ModelAdmin):
    list_display = ['user', 'title', 'created_at']
    search_fields = ['user__username', 'title']


@admin.register(ChatHistory)
class ChatHistoryAdmin(admin.ModelAdmin):
    list_display = ['user', 'message', 'model_used', 'timestamp']
    list_filter = ['model_used', 'timestamp']
    search_fields = ['user__username', 'message', 'response']
    readonly_fields = ['timestamp']
