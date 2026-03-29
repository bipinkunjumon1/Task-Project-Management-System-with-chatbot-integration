"""Views for project management."""
from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django.db.models import Count, Q
from .models import Project
from .serializers import ProjectSerializer, ProjectWriteSerializer


class IsAdminOrManager(permissions.BasePermission):
    """Only admin or manager can create/edit/delete projects."""
    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return True
        return request.user.role in ['admin', 'manager']


class ProjectViewSet(viewsets.ModelViewSet):
    """CRUD for projects with role-based access."""
    permission_classes = [permissions.IsAuthenticated, IsAdminOrManager]

    def get_serializer_class(self):
        if self.request.method in ['POST', 'PUT', 'PATCH']:
            return ProjectWriteSerializer
        return ProjectSerializer

    def get_queryset(self):
        user = self.request.user
        # Admin sees all, others see projects they own or are member of
        if user.role == 'admin':
            qs = Project.objects.all()
        else:
            qs = Project.objects.filter(
                Q(owner=user) | Q(members=user)
            ).distinct()

        # Filters
        status_filter = self.request.query_params.get('status')
        if status_filter:
            qs = qs.filter(status=status_filter)

        search = self.request.query_params.get('search')
        if search:
            qs = qs.filter(Q(name__icontains=search) | Q(description__icontains=search))

        return qs.order_by('-created_at')

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)

    @action(detail=False, methods=['get'], url_path='dashboard-summary')
    def dashboard_summary(self, request):
        """Return dashboard summary stats."""
        user = request.user

        if user.role == 'admin':
            projects = Project.objects.all()
            from apps.tasks.models import Task
            tasks = Task.objects.all()
        else:
            projects = Project.objects.filter(
                Q(owner=user) | Q(members=user)
            ).distinct()
            from apps.tasks.models import Task
            tasks = Task.objects.filter(
                Q(project__in=projects) | Q(assigned_to=user)
            ).distinct()

        total_projects = projects.count()
        total_tasks = tasks.count()
        completed_tasks = tasks.filter(status='completed').count()

        tasks_by_status = list(
            tasks.values('status').annotate(count=Count('id'))
        )

        from apps.accounts.models import User
        workload = []
        for u in User.objects.all():
            user_tasks = tasks.filter(assigned_to=u)
            if user_tasks.exists():
                workload.append({
                    'user': u.username,
                    'full_name': u.full_name,
                    'total': user_tasks.count(),
                    'completed': user_tasks.filter(status='completed').count(),
                    'in_progress': user_tasks.filter(status='in_progress').count(),
                    'pending': user_tasks.filter(status='pending').count(),
                })

        recent_tasks = tasks.order_by('-created_at')[:5]
        from apps.tasks.serializers import TaskSerializer
        recent_tasks_data = TaskSerializer(recent_tasks, many=True).data

        return Response({
            'total_projects': total_projects,
            'total_tasks': total_tasks,
            'completed_tasks': completed_tasks,
            'pending_tasks': tasks.filter(status='pending').count(),
            'in_progress_tasks': tasks.filter(status='in_progress').count(),
            'tasks_by_status': tasks_by_status,
            'workload_per_user': workload,
            'recent_tasks': recent_tasks_data,
        })

    @action(detail=True, methods=['get'], url_path='stats')
    def project_stats(self, request, pk=None):
        """Return stats for a single project."""
        project = self.get_object()
        from apps.tasks.models import Task
        tasks = project.tasks.all()
        return Response({
            'total_tasks': tasks.count(),
            'completed': tasks.filter(status='completed').count(),
            'in_progress': tasks.filter(status='in_progress').count(),
            'pending': tasks.filter(status='pending').count(),
            'completion_percentage': project.completion_percentage,
        })
