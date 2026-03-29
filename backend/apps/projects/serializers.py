"""Serializers for projects app."""
from rest_framework import serializers
from apps.accounts.serializers import UserSerializer
from .models import Project


class ProjectSerializer(serializers.ModelSerializer):
    """Full project serializer."""
    owner = UserSerializer(read_only=True)
    members = UserSerializer(many=True, read_only=True)
    member_ids = serializers.PrimaryKeyRelatedField(
        source='members', many=True, read_only=True
    )
    task_count = serializers.ReadOnlyField()
    completed_task_count = serializers.ReadOnlyField()
    completion_percentage = serializers.ReadOnlyField()

    class Meta:
        model = Project
        fields = [
            'id', 'name', 'description', 'status', 'owner', 'members',
            'member_ids', 'deadline', 'task_count', 'completed_task_count',
            'completion_percentage', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'owner', 'created_at', 'updated_at']


class ProjectWriteSerializer(serializers.ModelSerializer):
    """Serializer for creating/updating projects."""
    member_ids = serializers.PrimaryKeyRelatedField(
        source='members',
        many=True,
        queryset=__import__('apps.accounts.models', fromlist=['User']).User.objects.all(),
        required=False
    )

    class Meta:
        model = Project
        fields = ['name', 'description', 'status', 'deadline', 'member_ids']

    def create(self, validated_data):
        members = validated_data.pop('members', [])
        project = Project.objects.create(**validated_data)
        if members:
            project.members.set(members)
        return project

    def update(self, instance, validated_data):
        members = validated_data.pop('members', None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        if members is not None:
            instance.members.set(members)
        return instance


class ProjectStatsSerializer(serializers.Serializer):
    """Serializer for project statistics."""
    total = serializers.IntegerField()
    active = serializers.IntegerField()
    completed = serializers.IntegerField()
    on_hold = serializers.IntegerField()
