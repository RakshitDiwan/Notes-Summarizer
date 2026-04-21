from django.db import models
from django.contrib.auth.models import User

class Note(models.Model):
    CATEGORY_CHOICES = [
        ('General', 'General'),
        ('Work', 'Work'),
        ('Personal', 'Personal'),
        ('College', 'College'),
    ]
    
    STATUS_CHOICES = [
        ('active', 'Active'),
        ('trash', 'Trash'),
    ]

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='notes')
    title = models.CharField(max_length=255, blank=True)
    content = models.JSONField(default=list) # BlockNote JSON structure
    summary = models.TextField(blank=True, null=True)
    category = models.CharField(max_length=50, choices=CATEGORY_CHOICES, default='General')
    is_pinned = models.BooleanField(default=False)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='active')
    tags = models.JSONField(default=list)
    action_items = models.JSONField(default=list)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.title or "Untitled Note"
