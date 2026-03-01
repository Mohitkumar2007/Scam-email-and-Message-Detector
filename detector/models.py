from pathlib import Path

from django.core.validators import FileExtensionValidator
from django.db import models


class Dataset(models.Model):
    name = models.CharField(max_length=255, blank=True)
    file = models.FileField(upload_to="datasets", validators=[FileExtensionValidator(["csv"])])
    uploaded_at = models.DateTimeField(auto_now_add=True)

    def save(self, *args, **kwargs):
        if not self.name and self.file:
            self.name = self.file.name
        super().save(*args, **kwargs)

    def delete(self, using=None, keep_parents=False):
        file_path = Path(self.file.path) if self.file else None
        super().delete(using=using, keep_parents=keep_parents)
        if file_path and file_path.exists():
            file_path.unlink()

    def __str__(self) -> str:
        return self.name
