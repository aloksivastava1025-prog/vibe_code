import os
import smtplib
from email.message import EmailMessage
from fastapi import BackgroundTasks

# Mock mode if credentials are missing
def send_email_background(background_tasks: BackgroundTasks, subject: str, email_to: str, body: dict):
    smtp_server = os.getenv("SMTP_SERVER", "smtp.gmail.com")
    smtp_port = os.getenv("SMTP_PORT", "587")
    smtp_user = os.getenv("SMTP_USER", "your-email@gmail.com")
    smtp_password = os.getenv("SMTP_PASSWORD", "your-app-password")
    
    # Check if we have real credentials
    if smtp_user == "your-email@gmail.com":
        print(f"[MOCK EMAIL] To: {email_to} | Subject: {subject} | Body: {body}")
        return

    message = EmailMessage()
    message["From"] = smtp_user
    message["To"] = email_to
    message["Subject"] = subject
    message.set_content(f"Hello {body.get('username', 'User')},\n\n{body.get('message', '')}")

    background_tasks.add_task(do_send_email, smtp_server, smtp_port, smtp_user, smtp_password, message)

def do_send_email(server, port, user, password, message):
    try:
        with smtplib.SMTP(server, int(port)) as smtp:
            smtp.starttls()
            smtp.login(user, password)
            smtp.send_message(message)
        print(f"[EMAIL SENT] To: {message['To']}")
    except Exception as e:
        print(f"[EMAIL FAILED] {e}")

def send_login_notification(background_tasks: BackgroundTasks, email: str, username: str):
    send_email_background(
        background_tasks,
        "Login Notification - VibeAnalytics",
        email,
        {
            "username": username,
            "message": "You have successfully logged into VibeAnalytics. If this wasn't you, please contact support immediately."
        }
    )
