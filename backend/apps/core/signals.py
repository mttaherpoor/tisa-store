from django.db import transaction
from django.db.models.signals import post_delete, post_save, pre_save
from django.dispatch import receiver

from .models import CustomUser, Profile


@receiver(post_save, sender=CustomUser)
def create_profile(sender, instance, created, raw, using, **kwargs):
    if created and not raw:
        Profile.objects.using(using).create(user=instance)


@receiver(pre_save, sender=Profile)
def remember_profile_image(sender, instance, raw, using, update_fields, **kwargs):
    instance._previous_image = None
    if raw or instance._state.adding or (update_fields is not None and 'profile_image' not in update_fields):
        return
    instance._previous_image = (
        sender.objects.using(using).filter(pk=instance.pk).values_list('profile_image', flat=True).first()
    )


@receiver(post_save, sender=Profile)
def delete_previous_profile_image(sender, instance, raw, using, **kwargs):
    previous = instance._previous_image
    if raw or not previous or previous == instance.profile_image.name:
        return
    delete_image_after_commit(previous, instance.profile_image.storage, using)


@receiver(post_delete, sender=Profile)
def delete_profile_image(sender, instance, using, **kwargs):
    image = instance.profile_image
    if image:
        delete_image_after_commit(image.name, image.storage, using)


def delete_image_after_commit(name, storage, using):
    def delete_if_unused():
        if not Profile.objects.using(using).filter(profile_image=name).exists():
            storage.delete(name)

    transaction.on_commit(delete_if_unused, using=using, robust=True)
