"""
Management command: python manage.py seed_data
Creates demo users, projects, and tasks for quick development testing.
"""
from django.core.management.base import BaseCommand
from apps.accounts.models import User
from apps.projects.models import Project
from apps.tasks.models import Task


class Command(BaseCommand):
    help = 'Seed the database with demo data'

    def handle(self, *args, **options):
        self.stdout.write('Seeding database...')

        # Users
        admin, _ = User.objects.get_or_create(
            username='admin',
            defaults={
                'email': 'admin@taskflow.dev',
                'first_name': 'Admin',
                'last_name': 'User',
                'role': 'admin',
                'is_staff': True,
                'is_superuser': True,
            }
        )
        admin.set_password('Admin123!')
        admin.save()

        manager, _ = User.objects.get_or_create(
            username='manager',
            defaults={
                'email': 'manager@taskflow.dev',
                'first_name': 'Sarah',
                'last_name': 'Manager',
                'role': 'manager',
            }
        )
        manager.set_password('Manager123!')
        manager.save()

        intern1, _ = User.objects.get_or_create(
            username='intern',
            defaults={
                'email': 'intern@taskflow.dev',
                'first_name': 'John',
                'last_name': 'Intern',
                'role': 'intern',
            }
        )
        intern1.set_password('Intern123!')
        intern1.save()

        self.stdout.write(self.style.SUCCESS('  ✓ Created 3 demo users'))

        # Projects
        project1, _ = Project.objects.get_or_create(
            name='Website Redesign',
            defaults={
                'description': 'Complete overhaul of the company website with modern UI.',
                'status': 'active',
                'owner': admin,
                'deadline': '2025-06-30',
            }
        )
        project1.members.set([manager, intern1])

        project2, _ = Project.objects.get_or_create(
            name='Mobile App v2',
            defaults={
                'description': 'New version of the mobile application with performance improvements.',
                'status': 'active',
                'owner': manager,
                'deadline': '2025-08-15',
            }
        )
        project2.members.set([intern1])

        project3, _ = Project.objects.get_or_create(
            name='API Integration',
            defaults={
                'description': 'Third-party API integrations for payment and analytics.',
                'status': 'on_hold',
                'owner': admin,
            }
        )

        self.stdout.write(self.style.SUCCESS('  ✓ Created 3 demo projects'))

        # Tasks
        tasks_data = [
            {
                'title': 'Design wireframes',
                'description': 'Create low-fidelity wireframes for all key pages',
                'status': 'completed',
                'priority': 'high',
                'project': project1,
                'assigned_to': manager,
                'created_by': admin,
            },
            {
                'title': 'Implement homepage',
                'description': 'Build the new homepage based on approved designs',
                'status': 'in_progress',
                'priority': 'high',
                'project': project1,
                'assigned_to': intern1,
                'created_by': manager,
            },
            {
                'title': 'Write unit tests',
                'description': 'Add unit tests for all API endpoints',
                'status': 'pending',
                'priority': 'medium',
                'project': project1,
                'assigned_to': intern1,
                'created_by': admin,
            },
            {
                'title': 'Performance audit',
                'description': 'Run Lighthouse audit and fix performance issues',
                'status': 'pending',
                'priority': 'urgent',
                'project': project2,
                'assigned_to': manager,
                'created_by': admin,
            },
            {
                'title': 'Update dependencies',
                'description': 'Update all npm packages to latest stable versions',
                'status': 'completed',
                'priority': 'low',
                'project': project2,
                'assigned_to': intern1,
                'created_by': manager,
            },
            {
                'title': 'Research payment providers',
                'description': 'Compare Stripe, PayPal, and Braintree integrations',
                'status': 'in_progress',
                'priority': 'medium',
                'project': project3,
                'assigned_to': manager,
                'created_by': admin,
            },
        ]

        for task_data in tasks_data:
            Task.objects.get_or_create(
                title=task_data['title'],
                project=task_data['project'],
                defaults=task_data
            )

        self.stdout.write(self.style.SUCCESS('  ✓ Created 6 demo tasks'))

        self.stdout.write(self.style.SUCCESS('\n✅ Database seeded successfully!'))
        self.stdout.write('\nDemo credentials:')
        self.stdout.write('  Admin:   admin / Admin123!')
        self.stdout.write('  Manager: manager / Manager123!')
        self.stdout.write('  Intern:  intern / Intern123!')
