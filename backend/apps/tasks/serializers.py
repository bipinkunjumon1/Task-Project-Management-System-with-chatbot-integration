"""Serializers for tasks app."""
from rest_framework import serializers
from apps.accounts.serializers import UserSerializer
from apps.projects.serializers import ProjectSerializer
from .models import Task


class TaskSerializer(serializers.ModelSerializer):
    """Full task serializer with nested user/project info."""
    assigned_to = UserSerializer(read_only=True)
    created_by = UserSerializer(read_only=True)
    project = ProjectSerializer(read_only=True)

    class Meta:
        model = Task
        fields = [
            'id', 'title', 'description', 'status', 'priority',
            'project', 'assigned_to', 'created_by',
            'deadline', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_by', 'created_at', 'updated_at']


class TaskWriteSerializer(serializers.ModelSerializer):
    """Serializer for creating/updating tasks."""
    assigned_to_id = serializers.IntegerField(required=False, allow_null=True)
    project_id = serializers.IntegerField(required=False, allow_null=True)

    class Meta:
        model = Task
        fields = [
            'title', 'description', 'status', 'priority',
            'project_id', 'assigned_to_id', 'deadline'
        ]

    def create(self, validated_data):
        return Task.objects.create(**validated_data)

    def update(self, instance, validated_data):
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        return instance


class TaskStatusUpdateSerializer(serializers.ModelSerializer):
    """Quick status update serializer."""

    class Meta:
        model = Task
        fields = ['status']
