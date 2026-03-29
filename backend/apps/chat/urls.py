"""URL configuration for chat app."""
from django.urls import path
from .views import (
    ChatSendView, ChatHistoryView, ChatClearView,
    ChatSessionListView, ChatExportPDFView
)

urlpatterns = [
    path('send/', ChatSendView.as_view(), name='chat-send'),
    path('history/', ChatHistoryView.as_view(), name='chat-history'),
    path('clear/', ChatClearView.as_view(), name='chat-clear'),
    path('sessions/', ChatSessionListView.as_view(), name='chat-sessions'),
    path('export-pdf/', ChatExportPDFView.as_view(), name='chat-export-pdf'),
]
