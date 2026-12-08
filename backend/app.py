from email.mime.text import MIMEText
from functools import wraps
import json
import os
import smtplib
import time
import uuid
from datetime import datetime, timedelta
from flask import Flask, jsonify, redirect, render_template, request, Response, session, url_for
from flask_cors import CORS
import mysql.connector
from werkzeug.utils import secure_filename

# Жобаның орналасқан жерін автоматты түрде нақты анықтау
backend_dir = os.path.abspath(os.path.dirname(__file__))

app = Flask(
    __name__,
    template_folder='templates',
    static_folder='static',
    static_url_path='/static',
)
app.secret_key = os.environ.get('FLASK_SECRET_KEY', 'renthub-secret-key-2026')
CORS(app)

# Құжаттар жүктелетін папканы баптау
UPLOAD_FOLDER = os.path.join(backend_dir, 'static', 'uploads')
ALLOWED_EXTENSIONS = {'pdf', 'png', 'jpg', 'jpeg', 'docx'}

os.makedirs(UPLOAD_FOLDER, exist_ok=True)

# SMTP баптаулары (қажет болса орта айнымалылары немесе өзіңіздің деректеріңізбен ауыстырыңыз)
SMTP_HOST = os.environ.get('SMTP_HOST', 'smtp.gmail.com')
SMTP_PORT = int(os.environ.get('SMTP_PORT', '587'))
SMTP_USER = os.environ.get('SMTP_USER', 'your_email@gmail.com')
SMTP_PASSWORD = os.environ.get('SMTP_PASSWORD', 'your_app_password')
SMTP_FROM = os.environ.get('SMTP_FROM', 'noreply@renthub.kz')


def allowed_file(filename):
  return (
      '.' in filename
      and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS
  )


ALLOWED_STATUSES = [
    'Draft',
    'Pending',
    'Active',
    'Paused',
    'Rented',
    'Rejected',
    'Archived',
    'Accepted',
    'Rescheduled',
    'Paid',
    'Failed',
    'Refunded',
]


def get_db_connection():
  return mysql.connector.connect(
      host='localhost', user='admin', password='123', database='renthub'
  )


def error_response(message, code):
  return jsonify({'success': False, 'message': message}), code


# --- 13-АПТА: NOTIFICATIONS + EMAIL КӨМЕКШІ ФУНКЦИЯЛАРЫ ---
def send_email_notification(to_email, title, message, link=None):
  if not to_email or SMTP_USER == 'your_email@gmail.com':
    return False
  try:
    full_link = f'http://127.0.0.1:5000{link}' if link else ''
    body = f'{message}\n\nСілтеме: {full_link}' if full_link else message
    msg = MIMEText(body, _charset='utf-8')
    msg['Subject'] = f'Renthub: {title}'
    msg['From'] = SMTP_FROM
    msg['To'] = to_email

    with smtplib.SMTP(SMTP_HOST, SMTP_PORT, timeout=10) as server:
      server.starttls()
      server.login(SMTP_USER, SMTP_PASSWORD)
      server.send_message(msg)
    return True
  except Exception as e:
    print('Email жіберу қатесі:', e)
    return False


def send_notification(
    user_id,
    notif_type,
    title,
    message,
    link=None,
    send_email=False,
    user_email=None,
    db_conn=None,
):
  """In-app хабарландыруды notifications кестесіне жазу және қажет болса Email жіберу."""
  owns_conn = False
  db = db_conn
  cursor = None
  try:
    if db is None:
      db = get_db_connection()
      owns_conn = True

    cursor = db.cursor(dictionary=True)
    cursor.execute(
        """
            INSERT INTO notifications (user_id, type, title, message, link)
            VALUES (%s, %s, %s, %s, %s)
        """,
        (user_id, notif_type, title, message, link),
    )

    resolved_email = user_email
    if send_email and not resolved_email:
      cursor.execute('SELECT email FROM users WHERE id = %s', (user_id,))
      u_row = cursor.fetchone()
      if u_row:
        resolved_email = u_row.get('email')

    if owns_conn:
      db.commit()

    if send_email and resolved_email:
      send_email_notification(resolved_email, title, message, link)
  except Exception as e:
    if owns_conn and db and db.is_connected():
      db.rollback()
    print('Notification error:', e)
  finally:
    if cursor:
      cursor.close()
    if owns_conn and db and db.is_connected():
      db.close()


def get_current_user_id():
  if session.get('user_id'):
    return int(session.get('user_id'))
  q_uid = request.args.get('user_id') or (
      request.get_json(silent=True) or {}
  ).get('user_id')
  if q_uid:
    try:
      return int(q_uid)
    except ValueError:
      pass
  return 1


def is_admin_user():
  if session.get('role') == 'admin':
    return True
  uid = get_current_user_id()
  db = None
  cursor = None
  try:
    db = get_db_connection()
    cursor = db.cursor(dictionary=True)
    cursor.execute('SELECT role FROM users WHERE id = %s', (uid,))
    row = cursor.fetchone()
    return bool(row and row.get('role') == 'admin')
  except Exception:
    return False
  finally:
    if cursor:
      cursor.close()
    if db and db.is_connected():
      db.close()


def admin_required(f):
  @wraps(f)
  def decorated_function(*args, **kwargs):
    if not is_admin_user():
      return jsonify({'error': 'Admin access required'}), 403
    return f(*args, **kwargs)

  return decorated_function


# --- HTML БЕТТЕРІН АШУ МАРШРУТТАРЫ ---
@app.route('/')
@app.route('/index.html')
def index():
  return render_template('index.html')


@app.route('/properties.html')
def properties_page():
  return render_template('properties.html')


@app.route('/property.html')
def property_detail_page():
  return render_template('property.html')


@app.route('/my-properties.html')
def my_properties_page():
  return render_template('my-properties.html')


@app.route('/messages')
@app.route('/messages.html')
def messages_page():
  return render_template('messages.html')


@app.route('/login.html')
def login_page():
  return render_template('login.html')


@app.route('/admin')
@app.route('/admin.html')
def admin_page():
  if not is_admin_user():
    return redirect('/')
  return render_template('admin.html')


# --- VIEWING / BOOKING SYSTEM МАРШРУТТАРЫ (10-апта) ---
@app.route('/viewing')
def viewing():
  db = None
  cursor = None
  requests_list = []
  try:
    db = get_db_connection()
    cursor = db.cursor(dictionary=True)
    cursor.execute('SELECT * FROM viewing_requests ORDER BY id DESC')
    requests_list = cursor.fetchall()
  except Exception as e:
    print('Viewing fetch error:', e)
  finally:
    if cursor:
      cursor.close()
    if db and db.is_connected():
      db.close()

  return render_template('viewing.html', requests=requests_list)


@app.route('/request-viewing', methods=['POST'])
def request_viewing():
  date = request.form.get('date')
  time_val = request.form.get('time')
  message = request.form.get('message')

  db = None
  cursor = None
  try:
    db = get_db_connection()
    cursor = db.cursor()
    cursor.execute(
        'INSERT INTO viewing_requests (viewing_date, viewing_time, message,'
        " tenant_name, status) VALUES (%s, %s, %s, %s, %s)",
        (date, time_val, message, 'Мирас', 'Pending'),
    )
    db.commit()
  except Exception as e:
    print('Viewing insert error:', e)
  finally:
    if cursor:
      cursor.close()
    if db and db.is_connected():
      db.close()

  return redirect(url_for('viewing'))


@app.route('/update-request-status', methods=['POST'])
def update_request_status():
  data = request.get_json()
  req_id = data.get('id')
  new_status = data.get('status')

  db = None
  cursor = None
  try:
    db = get_db_connection()
    cursor = db.cursor()
    cursor.execute(
        'UPDATE viewing_requests SET status = %s WHERE id = %s',
        (new_status, req_id),
    )
    db.commit()
    return jsonify({'success': True})
  except Exception as e:
    print('Status update error:', e)
    return jsonify({'success': False, 'message': str(e)}), 500
  finally:
    if cursor:
      cursor.close()
    if db and db.is_connected():
      db.close()


# --- 11-АПТА: RENTAL APPLICATION + DOCUMENTS МАРШРУТТАРЫ ---
@app.route('/api/applications', methods=['POST'])
def create_application():
  raw_tenant_id = request.form.get('tenant_id')
  try:
    tenant_id = int(raw_tenant_id) if raw_tenant_id else 1
  except ValueError:
    tenant_id = 1

  property_id = request.form.get('property_id')
  employment = request.form.get('employment')
  income = request.form.get('income')
  move_in_date = request.form.get('move_in_date')
  num_tenants = request.form.get('num_tenants', 1)
  pets = request.form.get('pets', 'None')
  message = request.form.get('message', '')

  if not property_id or not employment or not income or not move_in_date:
    return error_response('Міндетті өрістерді толтырыңыз', 400)

  db = None
  cursor = None
  try:
    db = get_db_connection()
    cursor = db.cursor(dictionary=True)

    insert_app_query = """
            INSERT INTO applications (property_id, tenant_id, employment, income, move_in_date, num_tenants, pets, message, status)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, 'Submitted')
        """
    cursor.execute(
        insert_app_query,
        (
            property_id,
            tenant_id,
            employment,
            income,
            move_in_date,
            num_tenants,
            pets,
            message,
        ),
    )
    app_id = cursor.lastrowid

    doc_types = ['ID', 'Income proof', 'Rental agreement', 'Other']
    for doc_type in doc_types:
      field_name = doc_type.lower().replace(' ', '_')
      files = request.files.getlist(field_name)

      for file in files:
        if file and allowed_file(file.filename):
          filename = secure_filename(file.filename)
          unique_filename = f"{app_id}_{doc_type.replace(' ', '_')}_{filename}"
          relative_path = f'static/uploads/{unique_filename}'
          absolute_path = os.path.join(UPLOAD_FOLDER, unique_filename)

          file.save(absolute_path)

          insert_doc_query = """
                        INSERT INTO application_documents (application_id, doc_type, file_path, original_filename)
                        VALUES (%s, %s, %s, %s)
                    """
          cursor.execute(
              insert_doc_query, (app_id, doc_type, relative_path, filename)
          )

    cursor.execute('SELECT price FROM properties WHERE id = %s', (property_id,))
    prop = cursor.fetchone()
    amount = prop['price'] if prop and prop['price'] else 180000

    cursor.execute('SELECT transaction_code FROM transactions ORDER BY id DESC LIMIT 1')
    last_tx = cursor.fetchone()
    next_code = 10021 if not last_tx else int(last_tx['transaction_code']) + 1

    insert_tx_query = """
            INSERT INTO transactions (transaction_code, transaction_uuid, application_id, tenant_id, amount, payment_type, status)
            VALUES (%s, %s, %s, %s, %s, 'Rent', 'Pending')
        """
    cursor.execute(
        insert_tx_query,
        (str(next_code), str(uuid.uuid4()), app_id, tenant_id, amount),
    )

    db.commit()
    return (
        jsonify({
            'success': True,
            'message': 'Application and transaction created successfully',
            'application_id': app_id,
            'redirect_url': '/payments',
        }),
        201,
    )

  except Exception as e:
    if db and db.is_connected():
      db.rollback()
    print('Application insert error:', e)
    return error_response(str(e), 500)
  finally:
    if cursor:
      cursor.close()
    if db and db.is_connected():
      db.close()


@app.route('/api/applications', methods=['GET'])
def get_applications():
  db = None
  cursor = None
  try:
    db = get_db_connection()
    cursor = db.cursor(dictionary=True)

    query = """
            SELECT a.*, p.title AS property_title, p.price AS property_price 
            FROM applications a
            JOIN properties p ON a.property_id = p.id
            ORDER BY a.created_at DESC
        """
    cursor.execute(query)
    apps = cursor.fetchall()

    for item in apps:
      cursor.execute(
          'SELECT doc_type, file_path, original_filename FROM'
          ' application_documents WHERE application_id = %s',
          (item['id'],),
      )
      item['documents'] = cursor.fetchall()

    return jsonify(apps), 200
  except Exception as e:
    print('Fetch applications error:', e)
    return error_response('Өтінімдерді алу мүмкін болмады', 500)
  finally:
    if cursor:
      cursor.close()
    if db and db.is_connected():
      db.close()


@app.route('/api/applications/<int:app_id>/status', methods=['PATCH'])
def update_application_status(app_id):
  data = request.get_json()
  new_status = data.get('status')
  valid_statuses = [
      'Submitted',
      'Under review',
      'Approved',
      'Rejected',
      'Cancelled',
  ]

  if new_status not in valid_statuses:
    return error_response('Қате статус мәні', 400)

  db = None
  cursor = None
  try:
    db = get_db_connection()
    cursor = db.cursor(dictionary=True)

    cursor.execute(
        'UPDATE applications SET status = %s WHERE id = %s', (new_status, app_id)
    )

    cursor.execute(
        """
            SELECT a.*, p.title AS property_title, p.price AS property_price, u.email AS tenant_email
            FROM applications a
            JOIN properties p ON a.property_id = p.id
            LEFT JOIN users u ON a.tenant_id = u.id
            WHERE a.id = %s
        """,
        (app_id,),
    )
    app_data = cursor.fetchone()

    # Trigger #2: Application approved -> жалға алушыға In-app + Email жіберу
    if new_status == 'Approved' and app_data:
      cursor.execute(
          'SELECT * FROM transactions WHERE application_id = %s', (app_id,)
      )
      existing_tx = cursor.fetchone()

      if not existing_tx:
        amount = (
            app_data['property_price'] if app_data['property_price'] else 180000
        )

        cursor.execute(
            'SELECT transaction_code FROM transactions ORDER BY id DESC LIMIT'
            ' 1'
        )
        last_tx = cursor.fetchone()
        next_code = (
            10021 if not last_tx else int(last_tx['transaction_code']) + 1
        )

        insert_tx_query = """
                        INSERT INTO transactions (transaction_code, transaction_uuid, application_id, tenant_id, amount, payment_type, status)
                        VALUES (%s, %s, %s, %s, %s, 'Rent', 'Pending')
                    """
        cursor.execute(
            insert_tx_query,
            (
                str(next_code),
                str(uuid.uuid4()),
                app_id,
                app_data['tenant_id'],
                amount,
            ),
        )

      db.commit()
      send_notification(
          user_id=app_data['tenant_id'],
          notif_type='application',
          title='Өтініміңіз мақұлданды',
          message=(
              f"'{app_data['property_title']}' пәтеріне берген өтініміңіз"
              ' мақұлданды! Төлем бетіне өтіңіз.'
          ),
          link='/payments',
          send_email=True,
          user_email=app_data.get('tenant_email'),
      )
    else:
      db.commit()

    return (
        jsonify({
            'success': True,
            'message': 'Status updated and transaction created successfully',
        }),
        200,
    )
  except Exception as e:
    if db and db.is_connected():
      db.rollback()
    print('Status update error:', e)
    return error_response(str(e), 500)
  finally:
    if cursor:
      cursor.close()
    if db and db.is_connected():
      db.close()


# --- 12-АПТА: PAYMENT SYSTEM МАРШРУТТАРЫ ---
@app.route('/payments')
def payments_page():
  return render_template('payments.html')


@app.route('/receipt/<transaction_code>')
def receipt_page(transaction_code):
  db = None
  cursor = None
  try:
    db = get_db_connection()
    cursor = db.cursor(dictionary=True)
    cursor.execute(
        'SELECT * FROM transactions WHERE transaction_code = %s',
        (transaction_code.replace('#', ''),),
    )
    tx = cursor.fetchone()
    if not tx:
      return 'Түбіртек табылмады', 404
    return render_template('receipt.html', tx=tx)
  except Exception as e:
    return str(e), 500
  finally:
    if cursor:
      cursor.close()
    if db and db.is_connected():
      db.close()


@app.route('/api/payments/history', methods=['GET'])
def get_payment_history():
  db = None
  cursor = None
  try:
    db = get_db_connection()
    cursor = db.cursor(dictionary=True)
    cursor.execute('SELECT * FROM transactions ORDER BY id DESC')
    transactions = cursor.fetchall()

    result = []
    for t in transactions:
      result.append({
          'code': f"#{t['transaction_code']}",
          'uuid': t['transaction_uuid'],
          'amount': f"{t['amount']:,}".replace(',', ' ') + ' ₸',
          'type': t['payment_type'],
          'status': t['status'],
          'date': str(t['created_at']),
      })
    return jsonify(result), 200
  except Exception as e:
    print('Payment history error:', e)
    return error_response('Төлем тарихын алу мүмкін болмады', 500)
  finally:
    if cursor:
      cursor.close()
    if db and db.is_connected():
      db.close()


@app.route('/api/payments/process', methods=['POST'])
def process_mock_payment():
  data = request.get_json()
  tx_code = data.get('transaction_code', '').replace('#', '')
  simulate_result = data.get('result', 'success')

  db = None
  cursor = None
  try:
    db = get_db_connection()
    cursor = db.cursor(dictionary=True)
    cursor.execute(
        """
            SELECT t.*, a.property_id, p.title AS property_title, c.landlord_id
            FROM transactions t
            LEFT JOIN applications a ON t.application_id = a.id
            LEFT JOIN properties p ON a.property_id = p.id
            LEFT JOIN conversations c ON c.property_id = a.property_id
            WHERE t.transaction_code = %s
            LIMIT 1
        """,
        (tx_code,),
    )
    tx = cursor.fetchone()

    if not tx:
      return error_response('Транзакция табылмады', 404)

    if simulate_result == 'success':
      cursor.execute(
          "UPDATE transactions SET status = 'Paid' WHERE id = %s", (tx['id'],)
      )
      db.commit()

      # Trigger #5: Payment received -> үй иесіне (landlord_id=2 әдепкі) хабарландыру жіберу
      landlord_id = tx.get('landlord_id') or 2
      prop_title = tx.get('property_title') or 'пәтер'
      send_notification(
          user_id=landlord_id,
          notif_type='payment',
          title='Төлем қабылданды',
          message=(
              f"#{tx['transaction_code']} төлемі ({tx['amount']:,} ₸) '{prop_title}'"
              ' бойынша сәтті расталды.'
          ).replace(',', ' '),
          link=f"/receipt/#{tx['transaction_code']}",
          send_email=False,
      )

      return (
          jsonify({
              'status': 'success',
              'message': 'Payment verified successfully',
              'transaction_id': tx['transaction_uuid'],
              'receipt_url': f"/receipt/#{tx['transaction_code']}",
          }),
          200,
      )
    else:
      cursor.execute(
          "UPDATE transactions SET status = 'Failed' WHERE id = %s", (tx['id'],)
      )
      db.commit()
      return (
          jsonify(
              {'status': 'failed', 'message': 'Payment declined by mock provider'}
          ),
          400,
      )
  except Exception as e:
    if db and db.is_connected():
      db.rollback()
    return error_response(str(e), 500)
  finally:
    if cursor:
      cursor.close()
    if db and db.is_connected():
      db.close()


@app.route('/api/payments/refund', methods=['POST'])
def refund_payment():
  data = request.get_json()
  tx_code = data.get('transaction_code', '').replace('#', '')

  db = None
  cursor = None
  try:
    db = get_db_connection()
    cursor = db.cursor(dictionary=True)
    cursor.execute(
        'SELECT * FROM transactions WHERE transaction_code = %s', (tx_code,)
    )
    tx = cursor.fetchone()

    if not tx or tx['status'] != 'Paid':
      return (
          error_response(
              'Тек сәтті төленген (Paid) транзакцияларды ғана қайтаруға болады',
              400,
          ),
          400,
      )

    cursor.execute(
        "UPDATE transactions SET status = 'Refunded' WHERE id = %s", (tx['id'],)
    )
    db.commit()
    return (
        jsonify({
            'success': True,
            'message': (
                f"Transaction #{tx['transaction_code']} refunded successfully"
            ),
        }),
        200,
    )
  except Exception as e:
    if db and db.is_connected():
      db.rollback()
    return error_response(str(e), 500)
  finally:
    if cursor:
      cursor.close()
    if db and db.is_connected():
      db.close()


# --- ПӘТЕРЛЕРДІ АЛУ API (МОДЕРАЦИЯ СҮЗГІСІМЕН) ---
@app.route('/api/properties', methods=['GET'])
def get_properties():
  include_all = request.args.get('include_all') == '1'
  db = None
  cursor = None
  try:
    db = get_db_connection()
    cursor = db.cursor(dictionary=True)
    if include_all and is_admin_user():
      cursor.execute('SELECT * FROM properties ORDER BY id DESC')
    else:
      cursor.execute(
          "SELECT * FROM properties WHERE moderation_status = 'approved' ORDER"
          ' BY id DESC'
      )
    return jsonify(cursor.fetchall())
  except mysql.connector.Error as e:
    return error_response(
        'Деректер базасынан пәтерлерді алу мүмкін болмады', 500
    )
  finally:
    if cursor:
      cursor.close()
    if db and db.is_connected():
      db.close()


# --- MESSENGER МАРШРУТТАРЫ ---
@app.route('/api/messages', methods=['POST'])
def send_message():
  data = request.get_json(silent=True)
  if not isinstance(data, dict):
    return error_response('JSON форматындағы деректерді жіберіңіз', 400)

  conversation_id = data.get('conversation_id')
  sender_id = data.get('sender_id')
  content = (data.get('content') or '').strip()

  if not conversation_id or not sender_id or not content:
    return error_response('Барлық өрістерді толтырыңыз', 400)

  db = None
  cursor = None
  try:
    db = get_db_connection()
    cursor = db.cursor(dictionary=True)

    # 1. Хабарламаны сақтау
    cursor.execute(
        """
            INSERT INTO messages (conversation_id, sender_id, content)
            VALUES (%s, %s, %s)
        """,
        (conversation_id, sender_id, content),
    )
    msg_id = cursor.lastrowid

    # 2. Әңгімелесуді алып, алушыны анықтау (Trigger #1: New message)
    cursor.execute(
        'SELECT tenant_id, landlord_id FROM conversations WHERE id = %s',
        (conversation_id,),
    )
    conv = cursor.fetchone()

    if conv:
      s_id = int(sender_id)
      recipient_id = (
          conv['landlord_id'] if s_id == conv['tenant_id'] else conv['tenant_id']
      )
      if recipient_id and int(recipient_id) != s_id:
        preview = content[:80] + ('...' if len(content) > 80 else '')
        send_notification(
            user_id=int(recipient_id),
            notif_type='message',
            title='Жаңа хабарлама',
            message=preview,
            link='/messages.html',
            send_email=False,
            db_conn=db,
        )

    db.commit()
    return jsonify({'success': True, 'message_id': msg_id}), 201

  except Exception as e:
    if db and db.is_connected():
      db.rollback()
    print('SEND_MSG_ERROR:', e)
    return error_response(f'Хабарламаны сақтау қатесі: {e}', 500)
  finally:
    if cursor:
      cursor.close()
    if db and db.is_connected():
      db.close()

@app.route('/api/stream/<int:conversation_id>', methods=['GET'])
def stream_messages(conversation_id):
  last_id = request.args.get('last_id', 0, type=int)
  db = None
  cursor = None
  try:
    db = get_db_connection()
    cursor = db.cursor(dictionary=True)

    if last_id == 0:
      cursor.execute(
          'SELECT * FROM messages WHERE conversation_id = %s ORDER BY id ASC',
          (conversation_id,),
      )
    else:
      cursor.execute(
          'SELECT * FROM messages WHERE conversation_id = %s AND id > %s ORDER'
          ' BY id ASC',
          (conversation_id, last_id),
      )

    messages = cursor.fetchall()

    for msg in messages:
      if msg.get('timestamp'):
        msg['timestamp'] = str(msg['timestamp'])

    return jsonify(messages), 200
  except Exception as e:
    app.logger.error('Stream error: %s', e)
    return jsonify([]), 500
  finally:
    if cursor:
      cursor.close()
    if db and db.is_connected():
      db.close()


# --- 13-АПТА: NOTIFICATIONS API МАРШРУТТАРЫ ---
@app.route('/api/notifications', methods=['GET'])
def get_notifications():
  user_id = get_current_user_id()
  db = None
  cursor = None
  try:
    db = get_db_connection()
    cursor = db.cursor(dictionary=True)
    cursor.execute(
        """
            SELECT * FROM notifications
            WHERE user_id = %s
            ORDER BY created_at DESC
            LIMIT 20
        """,
        (user_id,),
    )
    notifs = cursor.fetchall()
    for n in notifs:
      if n.get('created_at'):
        n['created_at'] = str(n['created_at'])
    return jsonify(notifs), 200
  except Exception as e:
    print('Notifications fetch error:', e)
    return error_response('Хабарландыруларды алу мүмкін болмады', 500)
  finally:
    if cursor:
      cursor.close()
    if db and db.is_connected():
      db.close()


@app.route('/api/notifications/read-all', methods=['POST'])
def mark_notifications_read():
  user_id = get_current_user_id()
  db = None
  cursor = None
  try:
    db = get_db_connection()
    cursor = db.cursor()
    cursor.execute(
        'UPDATE notifications SET is_read = TRUE WHERE user_id = %s', (user_id,)
    )
    db.commit()
    return jsonify({'status': 'ok'}), 200
  except Exception as e:
    if db and db.is_connected():
      db.rollback()
    return error_response(str(e), 500)
  finally:
    if cursor:
      cursor.close()
    if db and db.is_connected():
      db.close()


# Trigger #4: Viewing tomorrow тексеру эндпоинты
@app.route('/api/notifications/check-viewings', methods=['POST', 'GET'])
def check_viewings_tomorrow():
  user_id = get_current_user_id()
  tomorrow_str = (datetime.now() + timedelta(days=1)).strftime('%Y-%m-%d')
  db = None
  cursor = None
  created_count = 0
  try:
    db = get_db_connection()
    cursor = db.cursor(dictionary=True)
    cursor.execute(
        """
            SELECT vr.*, p.title AS property_title
            FROM viewing_requests vr
            LEFT JOIN properties p ON vr.property_id = p.id
            WHERE vr.viewing_date = %s AND vr.status != 'Cancelled'
        """,
        (tomorrow_str,),
    )
    tomorrow_viewings = cursor.fetchall()

    for v in tomorrow_viewings:
      prop_title = v.get('property_title') or f"пәтер #{v.get('property_id')}"
      v_time = str(v.get('viewing_time') or '')
      msg = (
          f"Ертең ({tomorrow_str} {v_time}) '{prop_title}' пәтерін қарау"
          ' кездесуі жоспарланған.'
      ).strip()

      # Бір кездесуге қайталанатын хабарландыруды болдырмау
      cursor.execute(
          """
                SELECT id FROM notifications
                WHERE user_id = %s AND type = 'viewing' AND message = %s
                LIMIT 1
            """,
          (user_id, msg),
      )
      if not cursor.fetchone():
        send_notification(
            user_id=user_id,
            notif_type='viewing',
            title='Ертең кездесу бар',
            message=msg,
            link='/viewing',
            send_email=False,
            db_conn=db,
        )
        created_count += 1

    db.commit()
    return jsonify({'status': 'ok', 'created': created_count}), 200
  except Exception as e:
    if db and db.is_connected():
      db.rollback()
    return error_response(str(e), 500)
  finally:
    if cursor:
      cursor.close()
    if db and db.is_connected():
      db.close()


# --- 13-АПТА: ADMIN PANEL & MODERATION API ---
@app.route('/api/admin/analytics', methods=['GET'])
@admin_required
def admin_analytics():
  db = None
  cursor = None
  try:
    db = get_db_connection()
    cursor = db.cursor(dictionary=True)

    cursor.execute('SELECT COUNT(*) AS total_users FROM users')
    users_count = cursor.fetchone()['total_users']

    cursor.execute(
        "SELECT COUNT(*) AS pending_props FROM properties WHERE"
        " moderation_status = 'pending'"
    )
    pending_props = cursor.fetchone()['pending_props']

    cursor.execute(
        "SELECT COALESCE(SUM(amount), 0) AS total_revenue FROM transactions"
        " WHERE status = 'Paid'"
    )
    revenue = cursor.fetchone()['total_revenue']

    cursor.execute(
        "SELECT COUNT(*) AS open_reports FROM reports WHERE status = 'pending'"
    )
    open_reports = cursor.fetchone()['open_reports']

    # Күдікті белсенділік (1 сағатта >= 5 хабарлама немесе >= 3 шағым)
    cursor.execute("""
            SELECT u.id, u.name, u.email,
                   COUNT(DISTINCT m.id) AS recent_messages,
                   COUNT(DISTINCT r.id) AS report_count
            FROM users u
            LEFT JOIN messages m ON m.sender_id = u.id
                AND m.timestamp >= (NOW() - INTERVAL 1 HOUR)
            LEFT JOIN reports r ON r.reporter_id = u.id
            GROUP BY u.id, u.name, u.email
            HAVING recent_messages >= 5 OR report_count >= 3
        """)
    suspicious = cursor.fetchall()

    return (
        jsonify({
            'total_users': users_count,
            'pending_properties': pending_props,
            'total_revenue': float(revenue),
            'open_reports': open_reports,
            'suspicious_activity': suspicious,
        }),
        200,
    )
  except Exception as e:
    return error_response(str(e), 500)
  finally:
    if cursor:
      cursor.close()
    if db and db.is_connected():
      db.close()


@app.route('/api/admin/users', methods=['GET'])
@admin_required
def admin_get_users():
  db = None
  cursor = None
  try:
    db = get_db_connection()
    cursor = db.cursor(dictionary=True)
    cursor.execute(
        'SELECT id, name, email, role, is_blocked FROM users ORDER BY id ASC'
    )
    return jsonify(cursor.fetchall()), 200
  except Exception as e:
    return error_response(str(e), 500)
  finally:
    if cursor:
      cursor.close()
    if db and db.is_connected():
      db.close()


@app.route('/api/admin/users/<int:user_id>/toggle-block', methods=['POST'])
@admin_required
def toggle_user_block(user_id):
  db = None
  cursor = None
  try:
    db = get_db_connection()
    cursor = db.cursor()
    cursor.execute(
        'UPDATE users SET is_blocked = NOT is_blocked WHERE id = %s', (user_id,)
    )
    db.commit()
    return jsonify({'status': 'updated'}), 200
  except Exception as e:
    if db and db.is_connected():
      db.rollback()
    return error_response(str(e), 500)
  finally:
    if cursor:
      cursor.close()
    if db and db.is_connected():
      db.close()


@app.route('/api/admin/properties', methods=['GET'])
@admin_required
def admin_get_properties():
  db = None
  cursor = None
  try:
    db = get_db_connection()
    cursor = db.cursor(dictionary=True)
    cursor.execute('SELECT * FROM properties ORDER BY id DESC')
    return jsonify(cursor.fetchall()), 200
  except Exception as e:
    return error_response(str(e), 500)
  finally:
    if cursor:
      cursor.close()
    if db and db.is_connected():
      db.close()


@app.route('/api/admin/properties/<int:prop_id>/moderate', methods=['POST'])
@admin_required
def moderate_property(prop_id):
  data = request.get_json() or {}
  action = data.get('action')  # 'approved' немесе 'rejected'
  reason = data.get('reason', '')

  if action not in ('approved', 'rejected'):
    return error_response('action тек approved немесе rejected болуы керек', 400)

  db = None
  cursor = None
  try:
    db = get_db_connection()
    cursor = db.cursor(dictionary=True)
    cursor.execute(
        """
            UPDATE properties
            SET moderation_status = %s, reject_reason = %s
            WHERE id = %s
        """,
        (action, reason, prop_id),
    )

    cursor.execute('SELECT * FROM properties WHERE id = %s', (prop_id,))
    prop = cursor.fetchone()
    db.commit()

    if prop:
      # Үй иесіне немесе модераторға хабарландыру (егер properties-те owner_id болса сол қолданылады)
      owner_id = prop.get('owner_id') or 1
      msg = (
          f"'{prop['title']}' хабарландыруы мақұлданды!"
          if action == 'approved'
          else f"Хабарландыру қабылданбады. Себебі: {reason}"
      )
      send_notification(
          user_id=owner_id,
          notif_type='property_match',
          title='Модерация нәтижесі',
          message=msg,
          link='/properties.html',
          send_email=False,
      )

      # Trigger #3: New property matches your search -> мақұлданған пәтер бойынша басқа қолданушыларға хабарландыру
      if action == 'approved':
        cursor.execute('SELECT id FROM users WHERE id != %s', (owner_id,))
        other_users = cursor.fetchall()
        for u in other_users:
          send_notification(
              user_id=u['id'],
              notif_type='property_match',
              title='Іздеуіңізге сай жаңа пәтер',
              message=(
                  f"{prop.get('city', '')} қаласында '{prop['title']}'"
                  f" ({prop.get('price', '')} ₸) пәтері ашылды."
              ),
              link='/properties.html',
              send_email=False,
          )

    return jsonify({'status': 'success'}), 200
  except Exception as e:
    if db and db.is_connected():
      db.rollback()
    return error_response(str(e), 500)
  finally:
    if cursor:
      cursor.close()
    if db and db.is_connected():
      db.close()


@app.route('/api/admin/reports', methods=['GET'])
@admin_required
def admin_get_reports():
  db = None
  cursor = None
  try:
    db = get_db_connection()
    cursor = db.cursor(dictionary=True)
    cursor.execute("""
            SELECT r.*, u.name AS reporter_name, p.title AS property_title
            FROM reports r
            LEFT JOIN users u ON r.reporter_id = u.id
            LEFT JOIN properties p ON r.property_id = p.id
            ORDER BY r.created_at DESC
        """)
    rows = cursor.fetchall()
    for r in rows:
      if r.get('created_at'):
        r['created_at'] = str(r['created_at'])
    return jsonify(rows), 200
  except Exception as e:
    return error_response(str(e), 500)
  finally:
    if cursor:
      cursor.close()
    if db and db.is_connected():
      db.close()


@app.route('/api/admin/reports/<int:report_id>/status', methods=['PATCH'])
@admin_required
def admin_update_report(report_id):
  data = request.get_json() or {}
  status = data.get('status')
  if status not in ('pending', 'resolved', 'dismissed'):
    return error_response('Қате report статусы', 400)

  db = None
  cursor = None
  try:
    db = get_db_connection()
    cursor = db.cursor()
    cursor.execute(
        'UPDATE reports SET status = %s WHERE id = %s', (status, report_id)
    )
    db.commit()
    return jsonify({'status': 'updated'}), 200
  except Exception as e:
    if db and db.is_connected():
      db.rollback()
    return error_response(str(e), 500)
  finally:
    if cursor:
      cursor.close()
    if db and db.is_connected():
      db.close()



@app.errorhandler(404)
def not_found_error(error):
    if request.path.startswith('/api/'):
        return jsonify({'success': False, 'error': 'Not found'}), 404
    return render_template('404.html'), 404

@app.errorhandler(500)
def internal_error(error):
    if request.path.startswith('/api/'):
        return jsonify({'success': False, 'error': 'Internal server error'}), 500
    return render_template('500.html'), 500


@app.route('/robots.txt')
def robots_txt():
    return app.send_static_file('robots.txt')

@app.route('/sitemap.xml')
def sitemap_xml():
    return app.send_static_file('sitemap.xml')

if __name__ == '__main__':
  app.run(debug=True, port=5000, threaded=True)