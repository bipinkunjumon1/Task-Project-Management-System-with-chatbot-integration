"""Django Channels WebSocket consumers for real-time task updates."""
import json
from channels.generic.websocket import AsyncWebsocketConsumer


class TaskConsumer(AsyncWebsocketConsumer):
    """
    WebSocket consumer for real-time task updates.
    All clients join the 'tasks' group and receive broadcasts.
    """

    GROUP_NAME = 'tasks'

    async def connect(self):
        """Accept WebSocket connection and join tasks group."""
        await self.channel_layer.group_add(self.GROUP_NAME, self.channel_name)
        await self.accept()
        await self.send(text_data=json.dumps({
            'type': 'connected',
            'message': 'Connected to TaskFlow real-time updates',
        }))

    async def disconnect(self, close_code):
        """Leave group on disconnect."""
        await self.channel_layer.group_discard(self.GROUP_NAME, self.channel_name)

    async def receive(self, text_data):
        """Handle messages from client (ping/pong keepalive)."""
        try:
            data = json.loads(text_data)
            if data.get('type') == 'ping':
                await self.send(text_data=json.dumps({'type': 'pong'}))
        except json.JSONDecodeError:
            pass

    async def task_update(self, event):
        """Receive task_update message from channel layer and forward to client."""
        await self.send(text_data=json.dumps({
            'type': 'task_update',
            'event': event.get('event'),
            'task': event.get('task'),
        }))
