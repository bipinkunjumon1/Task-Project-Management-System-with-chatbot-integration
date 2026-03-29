"""Views for AI chatbot functionality using Groq API."""

import io
from groq import Groq
from django.conf import settings
from django.http import HttpResponse
from rest_framework import generics, permissions
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import ChatHistory, ChatSession
from .serializers import (
    ChatHistorySerializer, ChatSendSerializer,
    ChatSessionSerializer
)


# 🧠 Fallback chatbot (always works)
def get_demo_response(message: str) -> str:
    msg = message.lower()

    if "task" in msg:
        return "📌 Break tasks into smaller steps and prioritize them."

    elif "project" in msg:
        return "📊 Define milestones and track progress regularly."

    elif "time" in msg or "productivity" in msg:
        return "⏱️ Try the Pomodoro technique (25 min focus + 5 min break)."

    elif "hello" in msg or "hi" in msg:
        return "👋 Hello! I’m your TaskFlow Assistant. How can I help you today?"

    return "🤖 I'm here to help with tasks, projects, and productivity. Ask me anything!"


# 🚀 Groq API function
def call_groq_api(message: str, conversation_history: list) -> str:
    """
    Call Groq API (chatbot)
    """

    api_key = settings.GROQ_API_KEY

    if not api_key:
        return "⚠️ Groq API key not configured."

    try:
        client = Groq(api_key=api_key)

        # 🧠 Build conversation context
        messages = [
            {
                "role": "system",
                "content": (
    "You are TaskFlow AI Assistant.\n"
    "Answer in SHORT, clear, and simple sentences.\n"
    "Limit response to 2–4 lines maximum.\n"
    "Avoid long explanations.\n"
    "Be concise like a chatbot.\n"
    "Focus only on key points."
)
            }
        ]

        # Add history
        for h in conversation_history[-5:]:
            messages.append({"role": "user", "content": h["message"]})
            messages.append({"role": "assistant", "content": h["response"]})

        # Add current message
        messages.append({"role": "user", "content": message})

        # 🚀 Groq API call
        response = client.chat.completions.create(
            model="llama-3.3-70b-versatile",  # fast + free model
            messages=messages,
            temperature=0.7
        )

        return response.choices[0].message.content.strip()

    except Exception as e:
        print("GROQ ERROR:", str(e))  # 👈 show error in terminal
        return get_demo_response(message)


class ChatSendView(APIView):
    """Send a message to the AI and get a response."""
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = ChatSendSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        message = serializer.validated_data['message']
        session_id = serializer.validated_data.get('session_id')

        # Get or create session
        if session_id:
            try:
                session = ChatSession.objects.get(id=session_id, user=request.user)
            except ChatSession.DoesNotExist:
                session = ChatSession.objects.create(user=request.user)
        else:
            session = ChatSession.objects.create(
                user=request.user,
                title=message[:50]
            )

        # Retrieve last 5 messages for context
        history = list(
            ChatHistory.objects.filter(user=request.user, session=session)
            .order_by('-timestamp')[:5]
            .values('message', 'response')
        )
        history.reverse()

        # ✅ Call Groq API
        ai_response = call_groq_api(message, history)

        # Save to DB
        chat_entry = ChatHistory.objects.create(
            user=request.user,
            session=session,
            message=message,
            response=ai_response,
            model_used="llama-3.3-70b-versatile",
        )

        # Update session title if first message
        if session.messages.count() == 1:
            session.title = message[:50]
            session.save()

        return Response({
            'id': chat_entry.id,
            'message': message,
            'response': ai_response,
            'session_id': session.id,
            'timestamp': chat_entry.timestamp,
        })


class ChatHistoryView(generics.ListAPIView):
    """Get chat history for the current user."""
    serializer_class = ChatHistorySerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        session_id = self.request.query_params.get('session_id')
        qs = ChatHistory.objects.filter(user=self.request.user)
        if session_id:
            qs = qs.filter(session_id=session_id)
        return qs.order_by('timestamp')


class ChatClearView(APIView):
    """Clear all chat history for current user."""
    permission_classes = [permissions.IsAuthenticated]

    def delete(self, request):
        session_id = request.query_params.get('session_id')
        if session_id:
            ChatHistory.objects.filter(user=request.user, session_id=session_id).delete()
            ChatSession.objects.filter(id=session_id, user=request.user).delete()
        else:
            ChatHistory.objects.filter(user=request.user).delete()
            ChatSession.objects.filter(user=request.user).delete()
        return Response({'message': 'Chat history cleared.'})


class ChatSessionListView(generics.ListCreateAPIView):
    """List and create chat sessions."""
    serializer_class = ChatSessionSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return ChatSession.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class ChatExportPDFView(APIView):
    """Export chat history as PDF using ReportLab."""
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        from reportlab.lib.pagesizes import letter
        from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
        from reportlab.lib.units import inch
        from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer
        from reportlab.lib import colors

        session_id = request.query_params.get('session_id')
        qs = ChatHistory.objects.filter(user=request.user)
        if session_id:
            qs = qs.filter(session_id=session_id)
        chats = qs.order_by('timestamp')

        buffer = io.BytesIO()
        doc = SimpleDocTemplate(buffer, pagesize=letter)
        styles = getSampleStyleSheet()

        title_style = ParagraphStyle('Title', parent=styles['Title'], textColor=colors.HexColor('#6C47FF'))
        user_style = ParagraphStyle('User', parent=styles['Normal'], backColor=colors.HexColor('#EEF2FF'), leftIndent=20, spaceAfter=6)
        bot_style = ParagraphStyle('Bot', parent=styles['Normal'], backColor=colors.HexColor('#F0FDF4'), leftIndent=20, spaceAfter=6)

        story = [
            Paragraph('TaskFlow Chat History', title_style),
            Paragraph(f'User: {request.user.full_name} | Exported: {__import__("datetime").datetime.now().strftime("%Y-%m-%d %H:%M")}', styles['Normal']),
            Spacer(1, 0.3 * inch),
        ]

        for chat in chats:
            ts = chat.timestamp.strftime('%Y-%m-%d %H:%M')
            story.append(Paragraph(f'<b>You [{ts}]:</b> {chat.message}', user_style))
            story.append(Paragraph(f'<b>Assistant:</b> {chat.response}', bot_style))
            story.append(Spacer(1, 0.1 * inch))

        doc.build(story)
        buffer.seek(0)

        response = HttpResponse(buffer, content_type='application/pdf')
        response['Content-Disposition'] = 'attachment; filename="taskflow-chat-history.pdf"'
        return response