"""Views for task management."""
import json
from channels.layers import get_channel_layer
from asgiref.sync import async_to_sync
from rest_framework import viewsets, permissions, status, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend
from django.db.models import Q
from .models import Task
from .serializers import TaskSerializer, TaskWriteSerializer, TaskStatusUpdateSerializer


def broadcast_task_update(event_type, task_data):
    """Broadcast task event to all connected WebSocket clients."""
    try:
        channel_layer = get_channel_layer()
        async_to_sync(channel_layer.group_send)(
            'tasks',
            {
                'type': 'task_update',
                'event': event_type,
                'task': task_data,
            }
        )
    except Exception:
        pass  # WebSocket broadcast is non-critical


class TaskViewSet(viewsets.ModelViewSet):
    """CRUD for tasks with real-time WebSocket broadcast."""
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['status', 'priority', 'project']
    search_fields = ['title', 'description']
    ordering_fields = ['created_at', 'deadline', 'priority']

    def get_serializer_class(self):
        if self.request.method in ['POST', 'PUT', 'PATCH']:
            return TaskWriteSerializer
        return TaskSerializer

    def get_queryset(self):
        user = self.request.user

        if user.role == 'intern':
            # Interns only see their assigned tasks
            qs = Task.objects.filter(assigned_to=user)
        elif user.role == 'admin':
            qs = Task.objects.all()
        else:
            # Managers see tasks in their projects
            qs = Task.objects.filter(
                Q(project__owner=user) |
                Q(project__members=user) |
                Q(created_by=user)
            ).distinct()

        # Filter by assigned_to
        assigned_to = self.request.query_params.get('assigned_to')
        if assigned_to:
            qs = qs.filter(assigned_to_id=assigned_to)

        return qs.select_related('assigned_to', 'created_by', 'project')

    def perform_create(self, serializer):
        task = serializer.save(created_by=self.request.user)
        # Broadcast creation
        task_data = TaskSerializer(task).data
        broadcast_task_update('created', task_data)

    def perform_update(self, serializer):
        task = serializer.save()
        task_data = TaskSerializer(task).data
        broadcast_task_update('updated', task_data)

    def perform_destroy(self, instance):
        task_id = instance.id
        instance.delete()
        broadcast_task_update('deleted', {'id': task_id})

    @action(detail=True, methods=['patch'], url_path='update-status')
    def update_status(self, request, pk=None):
        """Quick status update endpoint."""
        task = self.get_object()
        serializer = TaskStatusUpdateSerializer(task, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        task = serializer.save()
        task_data = TaskSerializer(task).data
        broadcast_task_update('updated', task_data)
        return Response(task_data)

    @action(detail=False, methods=['get'], url_path='my-tasks')
    def my_tasks(self, request):
        """Return tasks assigned to current user."""
        tasks = Task.objects.filter(assigned_to=request.user).order_by('-created_at')
        serializer = TaskSerializer(tasks, many=True)
        return Response(serializer.data)
