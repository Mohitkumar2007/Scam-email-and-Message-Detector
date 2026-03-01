from django import forms


class TextCheckForm(forms.Form):
    text = forms.CharField(
        label='Email or Message Text',
        widget=forms.Textarea(attrs={'rows': 10, 'placeholder': 'Paste the email or message text here...'}),
    )
