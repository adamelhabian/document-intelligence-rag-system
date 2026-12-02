#!/bin/bash -> بيحدد إن الملف هيتنفذ باستخدام Bash Shell.

# i put inside this file commands i want it to run after the docker image be created , not during building docker img
set -e # لو أي Command فشل (رجّع Error)، السكريبت هيوقف التنفيذ فوراً.

echo "Running database migrations..." # بيطبع رسالة في الـ Terminal لتوضيح إن Database Migrations بدأت.
cd /app/models/db_shemes/rag_db/
alembic upgrade head # بيطبّق كل Database Migrations الموجودة لحد آخر إصدار (Head)، وبيحدّث Database Schema
cd /app # يرجع لمجلد التطبيق الرئيسي.