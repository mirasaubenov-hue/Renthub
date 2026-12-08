import mysql.connector

try:
    db = mysql.connector.connect(
        host="localhost",
        user="admin",
        password="123",
        database="renthub"
    )

    print("MySQL-ге қосылу сәтті орындалды!")

    db.close()

except mysql.connector.Error as err:
    print("MySQL қатесі:", err)