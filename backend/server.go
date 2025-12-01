package main

import (
	"database/sql"
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"path/filepath"
	"strings"
	"time"
	"unicode/utf8"

	_ "github.com/go-sql-driver/mysql"
	"github.com/golang-jwt/jwt/v4"
	"github.com/gorilla/mux"
	"golang.org/x/crypto/bcrypt"
)

var DB *sql.DB
var jwtSecret = []byte("blamethegame") // Замените на случайный секретный ключ

// JWT Claims структура
type Claims struct {
	UserID   int    `json:"user_id"`
	Username string `json:"username"`
	jwt.StandardClaims
}
type OpenChatRequest struct {
	FromUserID int `json:"from_user_id"`
	AccountID  int `json:"account_id"`
}
type User struct {
	ID        int       `json:"id"`
	FullName  string    `json:"full_name"`
	Login     string    `json:"login"`
	Password  string    `json:"-"`
	Role      string    `json:"role"`
	Email     string    `json:"email"`
	Balance   float64   `json:"balance"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}
type Account struct {
	ID          int       `json:"id"`
	UserID      int       `json:"user_id"`
	Title       string    `json:"title"`
	Description string    `json:"description"`
	Price       float64   `json:"price"`
	Game        string    `json:"game"`
	Category    string    `json:"category"`
	Status      string    `json:"status"`
	CreatedAt   time.Time `json:"created_at"`
	SellerName  string    `json:"seller_name"` // Имя продавца
}
type RegisterRequest struct {
	Username        string `json:"username"`
	Email           string `json:"email"`
	Password        string `json:"password"`
	ConfirmPassword string `json:"confirm_password"`
}

type RegisterResponse struct {
	Success bool   `json:"success"`
	Message string `json:"message"`
	UserID  int64  `json:"user_id,omitempty"`
}

type LoginRequest struct {
	Username string `json:"username"`
	Password string `json:"password"`
}

type AccountRequest struct {
	Title       string  `json:"title"`
	Description string  `json:"description"`
	Price       float64 `json:"price"`
	Game        string  `json:"game"`
	Category    string  `json:"category"`
}

type AccountResponse struct {
	Success   bool   `json:"success"`
	Message   string `json:"message"`
	AccountID int64  `json:"account_id,omitempty"`
}

func InitDB() error {
	host := "localhost"
	port := "3306"
	user := "root"
	password := "159753123"
	database := "Market_DB"

	connString := fmt.Sprintf("%s:%s@tcp(%s:%s)/%s?parseTime=true&charset=utf8mb4",
		user, password, host, port, database)

	log.Printf("🔗 Подключаемся к MySQL: %s@%s:%s", user, host, port)

	var err error
	DB, err = sql.Open("mysql", connString)
	if err != nil {
		return fmt.Errorf("ошибка подключения к БД: %v", err)
	}

	// Проверяем подключение
	err = DB.Ping()
	if err != nil {
		return fmt.Errorf("не удалось подключиться к БД: %v", err)
	}
	err = createAccountsTable()
	if err != nil {
		return fmt.Errorf("ошибка создания таблицы Accounts: %v", err)
	}
	// Создаем таблицу Users если не существует
	err = createUsersTable()
	if err != nil {
		return fmt.Errorf("ошибка создания таблицы: %v", err)
	}
	err = CreateMessagesTable()
	if err != nil {
		return fmt.Errorf("ошибка создания таблицы Messages: %v", err)
	}
	// СОЗДАЕМ АДМИНИСТРАТОРА
	err = CreateAdminUser()
	if err != nil {
		log.Printf("⚠️ Предупреждение: не удалось создать администратора: %v", err)
	}

	log.Println("✅ Успешное подключение к MySQL")
	log.Printf("📊 База данных: %s", database)
	return nil
}
func createAccountsTable() error {
	query := `
    CREATE TABLE IF NOT EXISTS Accounts (
        ID INT AUTO_INCREMENT PRIMARY KEY,
        UserID INT NOT NULL,
        Title VARCHAR(100) NOT NULL,
        Description TEXT NOT NULL,
        Price DECIMAL(10,2) NOT NULL,
        Game VARCHAR(50),
        Category VARCHAR(50),
        Status VARCHAR(20) DEFAULT 'active',
        CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UpdatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (UserID) REFERENCES Users(ID) ON DELETE CASCADE
    )`

	_, err := DB.Exec(query)
	return err
}
func CreateAdminUser() error {
	// Проверяем, существует ли уже администратор
	var adminExists bool
	err := DB.QueryRow("SELECT COUNT(*) FROM Users WHERE Login = 'ADmin'").Scan(&adminExists)
	if err != nil {
		return err
	}

	if adminExists {
		return nil
	}

	// Хэшируем пароль
	hashedPassword, err := HashPassword("wss410")
	if err != nil {
		return fmt.Errorf("ошибка хэширования пароля администратора: %v", err)
	}

	// Создаем администратора
	query := `INSERT INTO Users (FullName, Login, Password, Email, Role, Balance) 
              VALUES (?, ?, ?, ?, 'admin', 0.00)`

	_, err = DB.Exec(query, "Administrator", "ADmin", hashedPassword, "admin@marketplace.com")
	if err != nil {
		return fmt.Errorf("ошибка создания администратора: %v", err)
	}
	return nil
}

// Структуры для системы сообщений
type Message struct {
	ID           int       `json:"id"`
	FromUserID   int       `json:"from_user_id"`
	ToUserID     int       `json:"to_user_id"`
	AccountID    int       `json:"account_id"`
	Content      string    `json:"content"`
	CreatedAt    time.Time `json:"created_at"`
	FromUsername string    `json:"from_username"`
	ToUsername   string    `json:"to_username"`
}

type SendMessageRequest struct {
	ToUserID  int    `json:"to_user_id"`
	AccountID int    `json:"account_id"`
	Content   string `json:"content"`
}

// CreateMessagesTable создает таблицу для сообщений
func CreateMessagesTable() error {
	query := `
    CREATE TABLE IF NOT EXISTS Messages (
        ID INT AUTO_INCREMENT PRIMARY KEY,
        FromUserID INT NOT NULL,
        ToUserID INT NOT NULL,
        AccountID INT NOT NULL,
        Content TEXT NOT NULL,
        CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (FromUserID) REFERENCES Users(ID) ON DELETE CASCADE,
        FOREIGN KEY (ToUserID) REFERENCES Users(ID) ON DELETE CASCADE,
        FOREIGN KEY (AccountID) REFERENCES Accounts(ID) ON DELETE CASCADE
    )`

	_, err := DB.Exec(query)
	return err
}
func GetChatPartners(userID int) ([]map[string]interface{}, error) {
	query := `
    SELECT DISTINCT
        CASE 
            WHEN m.FromUserID = ? THEN m.ToUserID 
            ELSE m.FromUserID 
        END as partner_id,
        u.Login as username,
        a.ID as account_id,
        a.Title as account_title,
        a.UserID as account_owner_id,
        MAX(m.CreatedAt) as last_message_time,
        COUNT(m.ID) as message_count
    FROM Messages m
    INNER JOIN Users u ON u.ID = CASE 
        WHEN m.FromUserID = ? THEN m.ToUserID 
        ELSE m.FromUserID 
    END
    INNER JOIN Accounts a ON m.AccountID = a.ID
    WHERE (m.FromUserID = ? OR m.ToUserID = ?)
    GROUP BY partner_id, u.Login, a.ID, a.Title, a.UserID
    ORDER BY last_message_time DESC`

	rows, err := DB.Query(query, userID, userID, userID, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var partners []map[string]interface{}
	for rows.Next() {
		var partnerID int
		var username string
		var accountID int
		var accountTitle string
		var accountOwnerID int
		var lastMessageTime time.Time
		var messageCount int

		err := rows.Scan(&partnerID, &username, &accountID, &accountTitle, &accountOwnerID, &lastMessageTime, &messageCount)
		if err != nil {
			return nil, err
		}

		partner := map[string]interface{}{
			"user_id":           partnerID,
			"username":          username,
			"account_id":        accountID,
			"account_title":     accountTitle,
			"account_owner_id":  accountOwnerID,
			"last_message_time": lastMessageTime,
			"message_count":     messageCount,
		}
		partners = append(partners, partner)
	}

	return partners, nil
}
func GetChatPartnersHandler(w http.ResponseWriter, r *http.Request) {
	log.Printf("📨 Получен запрос на получение списка чатов")

	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Access-Control-Allow-Methods", "GET, OPTIONS")
	w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")

	if r.Method == "OPTIONS" {
		w.WriteHeader(http.StatusOK)
		return
	}

	if r.Method != "GET" {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	// Проверяем авторизацию
	claims, err := GetUserFromRequest(r)
	if err != nil {
		log.Printf("❌ Ошибка аутентификации: %v", err)
		sendMessageError(w, "Authentication required", http.StatusUnauthorized)
		return
	}

	// Получаем список чатов пользователя
	chatPartners, err := GetChatPartners(claims.UserID)
	if err != nil {
		log.Printf("❌ Ошибка получения списка чатов: %v", err)
		sendMessageError(w, "Error fetching chat partners", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(chatPartners)
	log.Printf("✅ Отправлен список чатов: %d", len(chatPartners))
}

// SendMessageHandler отправляет сообщение
func SendMessageHandler(w http.ResponseWriter, r *http.Request) {
	log.Printf("📨 Получен запрос на отправку сообщения")

	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Access-Control-Allow-Methods", "POST, OPTIONS")
	w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")

	if r.Method == "OPTIONS" {
		w.WriteHeader(http.StatusOK)
		return
	}

	if r.Method != "POST" {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	// Проверяем авторизацию
	claims, err := GetUserFromRequest(r)
	if err != nil {
		log.Printf("❌ Ошибка аутентификации: %v", err)
		sendMessageError(w, "Authentication required", http.StatusUnauthorized)
		return
	}

	var req SendMessageRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		log.Printf("❌ Ошибка парсинга JSON: %v", err)
		sendMessageError(w, "Invalid data format", http.StatusBadRequest)
		return
	}

	// Валидация
	if req.Content == "" {
		sendMessageError(w, "Message content is required", http.StatusBadRequest)
		return
	}

	// Создаем таблицу если не существует
	err = CreateMessagesTable()
	if err != nil {
		log.Printf("❌ Ошибка создания таблицы сообщений: %v", err)
		sendMessageError(w, "Internal server error", http.StatusInternalServerError)
		return
	}

	// Сохраняем сообщение
	messageID, err := SaveMessage(claims.UserID, req.ToUserID, req.AccountID, req.Content)
	if err != nil {
		log.Printf("❌ Ошибка сохранения сообщения: %v", err)
		sendMessageError(w, "Error sending message", http.StatusInternalServerError)
		return
	}

	log.Printf("✅ Сообщение отправлено: ID=%d, from=%d, to=%d", messageID, claims.UserID, req.ToUserID)

	response := map[string]interface{}{
		"success":    true,
		"message":    "Message sent successfully",
		"message_id": messageID,
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(response)
}
func GetAccountOwnerHandler(w http.ResponseWriter, r *http.Request) {
	log.Printf("📨 Получен запрос на получение владельца аккаунта")

	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Access-Control-Allow-Methods", "GET, OPTIONS")
	w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")

	if r.Method == "OPTIONS" {
		w.WriteHeader(http.StatusOK)
		return
	}

	if r.Method != "GET" {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	accountID := r.URL.Query().Get("account_id")
	if accountID == "" {
		http.Error(w, "Account ID is required", http.StatusBadRequest)
		return
	}

	owner, err := GetAccountOwner(accountID)
	if err != nil {
		log.Printf("❌ Ошибка получения владельца аккаунта: %v", err)
		http.Error(w, "Error fetching account owner", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(owner)
}
func GetAccountOwner(accountID string) (map[string]interface{}, error) {
	query := `
    SELECT u.ID, u.Login, u.Email, a.Title 
    FROM Accounts a 
    INNER JOIN Users u ON a.UserID = u.ID 
    WHERE a.ID = ?`

	var userID int
	var username, email, accountTitle string

	err := DB.QueryRow(query, accountID).Scan(&userID, &username, &email, &accountTitle)
	if err != nil {
		return nil, err
	}

	owner := map[string]interface{}{
		"user_id":       userID,
		"username":      username,
		"email":         email,
		"account_title": accountTitle,
	}

	return owner, nil
}
func GetMyAccountsHandler(w http.ResponseWriter, r *http.Request) {
	log.Printf("📨 Получен запрос на получение моих аккаунтов")

	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Access-Control-Allow-Methods", "GET, OPTIONS")
	w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")

	if r.Method == "OPTIONS" {
		w.WriteHeader(http.StatusOK)
		return
	}

	if r.Method != "GET" {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	// Проверяем авторизацию
	claims, err := GetUserFromRequest(r)
	if err != nil {
		log.Printf("❌ Ошибка аутентификации: %v", err)
		sendMessageError(w, "Authentication required", http.StatusUnauthorized)
		return
	}

	accounts, err := GetUserAccounts(claims.UserID)
	if err != nil {
		log.Printf("❌ Ошибка получения аккаунтов пользователя: %v", err)
		sendMessageError(w, "Error fetching accounts", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(accounts)
}
func GetUserAccounts(userID int) ([]Account, error) {
	query := `
    SELECT a.ID, a.UserID, a.Title, a.Description, a.Price, a.Game, a.Category, a.Status, a.CreatedAt, u.Login as SellerName
    FROM Accounts a
    LEFT JOIN Users u ON a.UserID = u.ID
    WHERE a.UserID = ?
    ORDER BY a.CreatedAt DESC`

	rows, err := DB.Query(query, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var accounts []Account
	for rows.Next() {
		var account Account
		err := rows.Scan(
			&account.ID,
			&account.UserID,
			&account.Title,
			&account.Description,
			&account.Price,
			&account.Game,
			&account.Category,
			&account.Status,
			&account.CreatedAt,
			&account.SellerName,
		)
		if err != nil {
			return nil, err
		}
		accounts = append(accounts, account)
	}

	return accounts, nil
}

// GetMessagesHandler получает сообщения пользователя
func GetMessagesHandler(w http.ResponseWriter, r *http.Request) {
	log.Printf("📨 Получен запрос на получение сообщений")

	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Access-Control-Allow-Methods", "GET, OPTIONS")
	w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")

	if r.Method == "OPTIONS" {
		w.WriteHeader(http.StatusOK)
		return
	}

	if r.Method != "GET" {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	// Проверяем авторизацию
	claims, err := GetUserFromRequest(r)
	if err != nil {
		log.Printf("❌ Ошибка аутентификации: %v", err)
		sendMessageError(w, "Authentication required", http.StatusUnauthorized)
		return
	}

	// Получаем сообщения пользователя
	messages, err := GetUserMessages(claims.UserID)
	if err != nil {
		log.Printf("❌ Ошибка получения сообщений: %v", err)
		sendMessageError(w, "Error fetching messages", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(messages)
	log.Printf("✅ Отправлено сообщений: %d", len(messages))
}

// SaveMessage сохраняет сообщение в БД
func SaveMessage(fromUserID, toUserID, accountID int, content string) (int64, error) {
	query := `INSERT INTO Messages (FromUserID, ToUserID, AccountID, Content) VALUES (?, ?, ?, ?)`

	result, err := DB.Exec(query, fromUserID, toUserID, accountID, content)
	if err != nil {
		return 0, err
	}

	messageID, err := result.LastInsertId()
	if err != nil {
		return 0, err
	}

	return messageID, nil
}

// GetUserMessages получает сообщения пользователя
func GetUserMessages(userID int) ([]Message, error) {
	query := `
    SELECT m.ID, m.FromUserID, m.ToUserID, m.AccountID, m.Content, m.CreatedAt,
           fu.Login as FromUsername, tu.Login as ToUsername
    FROM Messages m
    LEFT JOIN Users fu ON m.FromUserID = fu.ID
    LEFT JOIN Users tu ON m.ToUserID = tu.ID
    WHERE m.FromUserID = ? OR m.ToUserID = ?
    ORDER BY m.CreatedAt DESC`

	rows, err := DB.Query(query, userID, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var messages []Message
	for rows.Next() {
		var message Message
		err := rows.Scan(
			&message.ID,
			&message.FromUserID,
			&message.ToUserID,
			&message.AccountID,
			&message.Content,
			&message.CreatedAt,
			&message.FromUsername,
			&message.ToUsername,
		)
		if err != nil {
			return nil, err
		}
		messages = append(messages, message)
	}

	return messages, nil
}

func sendMessageError(w http.ResponseWriter, message string, statusCode int) {
	response := map[string]interface{}{
		"success": false,
		"message": message,
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(statusCode)
	json.NewEncoder(w).Encode(response)
}
func createUsersTable() error {
	query := `
	CREATE TABLE IF NOT EXISTS Users (
		ID INT AUTO_INCREMENT PRIMARY KEY,
		FullName VARCHAR(100) NOT NULL,
		Login VARCHAR(50) UNIQUE NOT NULL,
		Password VARCHAR(255) NOT NULL,
		Role VARCHAR(20) DEFAULT 'user',
		Email VARCHAR(100) UNIQUE NOT NULL,
		Balance DECIMAL(10,2) DEFAULT 0.00,
		CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		UpdatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
	)`

	_, err := DB.Exec(query)
	if err != nil {
		return fmt.Errorf("ошибка создания таблицы Users: %v", err)
	}
	return nil
}
func GenerateJWT(userID int, username string) (string, error) {
	expirationTime := time.Now().Add(24 * time.Hour) // Токен на 24 часа

	claims := &Claims{
		UserID:   userID,
		Username: username,
		StandardClaims: jwt.StandardClaims{
			ExpiresAt: expirationTime.Unix(),
			Issuer:    "marketplace",
		},
	}

	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	return token.SignedString(jwtSecret)
}
func VerifyJWT(tokenString string) (*Claims, error) {
	claims := &Claims{}

	token, err := jwt.ParseWithClaims(tokenString, claims, func(token *jwt.Token) (interface{}, error) {
		return jwtSecret, nil
	})

	if err != nil {
		return nil, err
	}

	if !token.Valid {
		return nil, fmt.Errorf("invalid token")
	}

	return claims, nil
}
func GetAllAccounts() ([]Account, error) {
	query := `
    SELECT a.ID, a.UserID, a.Title, a.Description, a.Price, a.Game, a.Category, a.Status, a.CreatedAt, u.Login as SellerName
    FROM Accounts a
    LEFT JOIN Users u ON a.UserID = u.ID
    WHERE a.Status = 'active'
    ORDER BY a.CreatedAt DESC`

	rows, err := DB.Query(query)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var accounts []Account
	for rows.Next() {
		var account Account
		err := rows.Scan(
			&account.ID,
			&account.UserID,
			&account.Title,
			&account.Description,
			&account.Price,
			&account.Game,
			&account.Category,
			&account.Status,
			&account.CreatedAt,
			&account.SellerName,
		)
		if err != nil {
			return nil, err
		}
		accounts = append(accounts, account)
	}

	return accounts, nil
}
func GetAccountsHandler(w http.ResponseWriter, r *http.Request) {
	log.Printf("📨 Получен запрос на получение всех аккаунтов")

	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Access-Control-Allow-Methods", "GET, OPTIONS")
	w.Header().Set("Access-Control-Allow-Headers", "Content-Type")

	if r.Method == "OPTIONS" {
		w.WriteHeader(http.StatusOK)
		return
	}

	if r.Method != "GET" {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	accounts, err := GetAllAccounts()
	if err != nil {
		log.Printf("❌ Ошибка получения аккаунтов: %v", err)
		http.Error(w, "Error fetching accounts", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(accounts)
	log.Printf("✅ Отправлено аккаунтов: %d", len(accounts))
}
func GetAccountHandler(w http.ResponseWriter, r *http.Request) {
	log.Printf("📨 Получен запрос на получение аккаунта")

	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Access-Control-Allow-Methods", "GET, OPTIONS")
	w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")

	if r.Method == "OPTIONS" {
		w.WriteHeader(http.StatusOK)
		return
	}

	if r.Method != "GET" {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	// Получаем ID аккаунта из URL параметров
	accountID := r.URL.Query().Get("id")
	if accountID == "" {
		http.Error(w, "Account ID is required", http.StatusBadRequest)
		return
	}

	account, err := GetAccountByID(accountID)
	if err != nil {
		log.Printf("❌ Ошибка получения аккаунта: %v", err)
		http.Error(w, "Account not found", http.StatusNotFound)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(account)
}

func DeleteAccountHandler(w http.ResponseWriter, r *http.Request) {
	log.Printf("📨 Получен запрос на удаление аккаунта")

	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Access-Control-Allow-Methods", "DELETE, OPTIONS")
	w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")

	if r.Method == "OPTIONS" {
		w.WriteHeader(http.StatusOK)
		return
	}

	if r.Method != "DELETE" {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	// Проверяем авторизацию
	claims, err := GetUserFromRequest(r)
	if err != nil {
		log.Printf("❌ Ошибка аутентификации: %v", err)
		sendAccountError(w, "Authentication required", http.StatusUnauthorized)
		return
	}

	log.Printf("👤 Аутентифицированный пользователь: ID=%d, Username=%s", claims.UserID, claims.Username)
	// В DeleteAccountHandler после успешной аутентификации:
	DebugUserInfo(claims.UserID)
	// Получаем ID аккаунта из URL параметров
	accountID := r.URL.Query().Get("id")
	if accountID == "" {
		log.Printf("❌ Account ID не указан")
		sendAccountError(w, "Account ID is required", http.StatusBadRequest)
		return
	}

	log.Printf("🎯 Попытка удаления аккаунта ID: %s", accountID)

	// Проверяем права доступа
	canDelete, err := CanUserDeleteAccount(claims.UserID, accountID)
	if err != nil {
		log.Printf("❌ Ошибка проверки прав: %v", err)
		sendAccountError(w, "Error checking permissions", http.StatusInternalServerError)
		return
	}

	if !canDelete {
		log.Printf("❌ Нет прав для удаления: user=%d, account=%s", claims.UserID, accountID)
		sendAccountError(w, "You don't have permission to delete this account", http.StatusForbidden)
		return
	}

	// Удаляем аккаунт
	err = DeleteAccount(accountID)
	if err != nil {
		log.Printf("❌ Ошибка удаления аккаунта: %v", err)
		sendAccountError(w, "Error deleting account", http.StatusInternalServerError)
		return
	}

	log.Printf("✅ Аккаунт удален: ID=%s пользователем=%d (%s)", accountID, claims.UserID, claims.Username)

	response := map[string]interface{}{
		"success": true,
		"message": "Account deleted successfully",
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(response)
}
func CanUserDeleteAccount(userID int, accountID string) (bool, error) {
	log.Printf("🔍 Проверка прав удаления: userID=%d, accountID=%s", userID, accountID)

	// Получаем информацию об аккаунте и пользователе
	var accountUserID int
	var userRole string
	var accountTitle string

	err := DB.QueryRow(`
        SELECT a.UserID, u.Role, a.Title 
        FROM Accounts a 
        LEFT JOIN Users u ON u.ID = ? 
        WHERE a.ID = ?`, userID, accountID).Scan(&accountUserID, &userRole, &accountTitle)

	if err != nil {
		log.Printf("❌ Ошибка запроса прав: %v", err)
		return false, err
	}

	// Пользователь может удалить если:
	// 1. Он владелец аккаунта
	// 2. Он администратор
	isOwner := userID == accountUserID
	isAdmin := userRole == "admin"
	canDelete := isOwner || isAdmin

	log.Printf("🔍 Результат проверки прав:")
	log.Printf("   👤 Текущий пользователь: ID=%d, Role=%s", userID, userRole)
	log.Printf("   📦 Владелец аккаунта: ID=%d", accountUserID)
	log.Printf("   🎯 Аккаунт: %s", accountTitle)
	log.Printf("   👑 Администратор: %v", isAdmin)
	log.Printf("   💎 Владелец: %v", isOwner)
	log.Printf("   ✅ Может удалить: %v", canDelete)

	return canDelete, nil
}
func DeleteAccount(accountID string) error {
	query := "DELETE FROM Accounts WHERE ID = ?"
	_, err := DB.Exec(query, accountID)
	return err
}
func GetAccountByID(accountID string) (*Account, error) {
	query := `
    SELECT a.ID, a.UserID, a.Title, a.Description, a.Price, a.Game, a.Category, a.Status, a.CreatedAt, u.Login as SellerName
    FROM Accounts a
    LEFT JOIN Users u ON a.UserID = u.ID
    WHERE a.ID = ? AND a.Status = 'active'`

	var account Account
	err := DB.QueryRow(query, accountID).Scan(
		&account.ID,
		&account.UserID,
		&account.Title,
		&account.Description,
		&account.Price,
		&account.Game,
		&account.Category,
		&account.Status,
		&account.CreatedAt,
		&account.SellerName,
	)
	if err != nil {
		return nil, err
	}

	return &account, nil
}
func GetUserFromRequest(r *http.Request) (*Claims, error) {
	authHeader := r.Header.Get("Authorization")
	if authHeader == "" {
		log.Printf("❌ Authorization header is missing")
		return nil, fmt.Errorf("authorization header required")
	}

	// Формат: "Bearer {token}"
	parts := strings.Split(authHeader, " ")
	if len(parts) != 2 || parts[0] != "Bearer" {
		log.Printf("❌ Invalid Authorization header format: %s", authHeader)
		return nil, fmt.Errorf("authorization header format must be Bearer {token}")
	}

	token := parts[1]
	log.Printf("🔑 Verifying JWT token: %s...", token[:min(10, len(token))])

	claims, err := VerifyJWT(token)
	if err != nil {
		log.Printf("❌ JWT verification failed: %v", err)
		return nil, err
	}

	log.Printf("✅ JWT verified for user: %s (ID: %d)", claims.Username, claims.UserID)
	return claims, nil
}

func min(a, b int) int {
	if a < b {
		return a
	}
	return b
}
func HashPassword(password string) (string, error) {
	bytes, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	return string(bytes), err
}

// CheckPasswordHash проверяет пароль с хэшем
func CheckPasswordHash(password, hash string) bool {
	err := bcrypt.CompareHashAndPassword([]byte(hash), []byte(password))
	return err == nil
}
func CreateAccount(userID int, req AccountRequest) (int64, error) {
	// Сначала создадим таблицу если не существует
	err := createAccountsTable()
	if err != nil {
		return 0, err
	}

	query := `INSERT INTO Accounts (UserID, Title, Description, Price, Game, Category, Status, CreatedAt) 
              VALUES (?, ?, ?, ?, ?, ?, 'active', NOW())`

	result, err := DB.Exec(query, userID, req.Title, req.Description, req.Price, req.Game, req.Category)
	if err != nil {
		return 0, err
	}

	accountID, err := result.LastInsertId()
	if err != nil {
		return 0, err
	}

	return accountID, nil
}
func CreateUser(fullName, username, password, email string) (int64, error) {
	log.Printf("🔄 Создаем пользователя: FullName=%s, Login=%s, Email=%s", fullName, username, email)

	// ХЭШИРУЕМ ПАРОЛЬ
	hashedPassword, err := HashPassword(password)
	if err != nil {
		log.Printf("❌ Ошибка хэширования пароля: %v", err)
		return 0, err
	}

	query := `INSERT INTO Users (FullName, Login, Password, Email, Role, Balance) 
              VALUES (?, ?, ?, ?, 'user', 0.00)`

	// ИСПОЛЬЗУЕМ ХЭШИРОВАННЫЙ ПАРОЛЬ
	result, err := DB.Exec(query, fullName, username, hashedPassword, email)
	if err != nil {
		log.Printf("❌ Ошибка выполнения INSERT запроса: %v", err)
		return 0, err
	}

	userID, err := result.LastInsertId()
	if err != nil {
		log.Printf("❌ Ошибка получения LastInsertId: %v", err)
		return 0, err
	}

	log.Printf("✅ Пользователь создан с ID: %d", userID)
	return userID, nil
}
func sendAccountError(w http.ResponseWriter, message string, statusCode int) {
	response := AccountResponse{
		Success: false,
		Message: message,
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(statusCode)
	json.NewEncoder(w).Encode(response)
}

func EmailExists(email string) (bool, error) {
	query := `SELECT COUNT(*) FROM Users WHERE Email = ?`
	var count int
	err := DB.QueryRow(query, email).Scan(&count)
	if err != nil {
		return false, err
	}
	return count > 0, nil
}

func UsernameExists(username string) (bool, error) {
	query := `SELECT COUNT(*) FROM Users WHERE Login = ?`
	var count int
	err := DB.QueryRow(query, username).Scan(&count)
	if err != nil {
		return false, err
	}
	return count > 0, nil
}

func GetUserByUsername(username string) (*User, error) {
	query := `
		SELECT ID, FullName, Login, Password, Role, Email, Balance, CreatedAt, UpdatedAt 
		FROM Users WHERE Login = ?`

	user := &User{}
	err := DB.QueryRow(query, username).Scan(
		&user.ID, &user.FullName, &user.Login, &user.Password, &user.Role,
		&user.Email, &user.Balance, &user.CreatedAt, &user.UpdatedAt,
	)
	if err != nil {
		return nil, err
	}

	return user, nil
}

func RegisterHandler(w http.ResponseWriter, r *http.Request) {
	log.Printf("📨 Получен запрос на регистрацию")

	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Access-Control-Allow-Methods", "POST, OPTIONS")
	w.Header().Set("Access-Control-Allow-Headers", "Content-Type")

	if r.Method == "OPTIONS" {
		w.WriteHeader(http.StatusOK)
		return
	}

	if r.Method != "POST" {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	var req RegisterRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		sendErrorResponse(w, "Invalid data format", http.StatusBadRequest)
		return
	}

	if err := validateRegistration(req); err != nil {
		sendErrorResponse(w, err.Error(), http.StatusBadRequest)
		return
	}

	emailExists, err := EmailExists(req.Email)
	if err != nil {
		sendErrorResponse(w, "Email check error", http.StatusInternalServerError)
		return
	}
	if emailExists {
		sendErrorResponse(w, "Email already registered", http.StatusBadRequest)
		return
	}

	usernameExists, err := UsernameExists(req.Username)
	if err != nil {
		sendErrorResponse(w, "Username check error", http.StatusInternalServerError)
		return
	}
	if usernameExists {
		sendErrorResponse(w, "Username already taken", http.StatusBadRequest)
		return
	}

	userID, err := CreateUser(req.Username, req.Username, req.Password, req.Email)
	if err != nil {
		sendErrorResponse(w, "Error creating user", http.StatusInternalServerError)
		return
	}

	response := RegisterResponse{
		Success: true,
		Message: "Account created successfully!",
		UserID:  userID,
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(response)
}

// CreateAccountHandler создает новый аккаунт для продажи
func CreateAccountHandler(w http.ResponseWriter, r *http.Request) {
	log.Printf("📨 Получен запрос на создание аккаунта")

	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Access-Control-Allow-Methods", "POST, OPTIONS")
	w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")

	if r.Method == "OPTIONS" {
		w.WriteHeader(http.StatusOK)
		return
	}

	if r.Method != "POST" {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	// ПОЛУЧАЕМ ПОЛЬЗОВАТЕЛЯ ИЗ JWT ТОКЕНА
	claims, err := GetUserFromRequest(r)
	if err != nil {
		log.Printf("❌ Ошибка аутентификации: %v", err)
		sendAccountError(w, "Authentication required: "+err.Error(), http.StatusUnauthorized)
		return
	}

	var req AccountRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		log.Printf("❌ Ошибка парсинга JSON: %v", err)
		sendAccountError(w, "Invalid data format", http.StatusBadRequest)
		return
	}

	// Валидация данных
	if err := validateAccount(req); err != nil {
		log.Printf("❌ Валидация аккаунта не пройдена: %v", err)
		sendAccountError(w, err.Error(), http.StatusBadRequest)
		return
	}

	// Создаем аккаунт в БД с REAL USER ID
	accountID, err := CreateAccount(claims.UserID, req)
	if err != nil {
		log.Printf("❌ Ошибка создания аккаунта: %v", err)
		sendAccountError(w, "Error creating account", http.StatusInternalServerError)
		return
	}

	log.Printf("✅ Аккаунт создан с ID: %d для пользователя ID: %d", accountID, claims.UserID)

	response := AccountResponse{
		Success:   true,
		Message:   "Account listed successfully!",
		AccountID: accountID,
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(response)
}
func validateAccount(req AccountRequest) error {
	if strings.TrimSpace(req.Title) == "" {
		return fmt.Errorf("Title is required")
	}
	if utf8.RuneCountInString(req.Title) < 3 {
		return fmt.Errorf("Title must be at least 3 characters")
	}
	if utf8.RuneCountInString(req.Title) > 100 {
		return fmt.Errorf("Title must not exceed 100 characters")
	}
	if strings.TrimSpace(req.Description) == "" {
		return fmt.Errorf("Description is required")
	}
	if req.Price <= 0 {
		return fmt.Errorf("Price must be greater than 0")
	}
	if req.Price > 100000 {
		return fmt.Errorf("Price is too high")
	}
	return nil
}

func validateRegistration(req RegisterRequest) error {
	if utf8.RuneCountInString(req.Username) < 3 {
		return fmt.Errorf("Username must be at least 3 characters")
	}
	if utf8.RuneCountInString(req.Username) > 50 {
		return fmt.Errorf("Username must not exceed 50 characters")
	}
	if req.Email == "" {
		return fmt.Errorf("Email is required")
	}
	if utf8.RuneCountInString(req.Password) < 6 {
		return fmt.Errorf("Password must be at least 6 characters")
	}
	if req.Password != req.ConfirmPassword {
		return fmt.Errorf("Passwords do not match")
	}
	return nil
}

func sendErrorResponse(w http.ResponseWriter, message string, statusCode int) {
	response := RegisterResponse{
		Success: false,
		Message: message,
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(statusCode)
	json.NewEncoder(w).Encode(response)
}
func LoginHandler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Access-Control-Allow-Methods", "POST, OPTIONS")
	w.Header().Set("Access-Control-Allow-Headers", "Content-Type")

	if r.Method == "OPTIONS" {
		w.WriteHeader(http.StatusOK)
		return
	}

	if r.Method != "POST" {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	var req struct {
		Username string `json:"username"`
		Password string `json:"password"`
	}

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		sendLoginError(w, "Invalid data format")
		return
	}

	// Получаем пользователя по username
	user, err := GetUserByUsername(req.Username)
	if err != nil {
		log.Printf("❌ Пользователь не найден: %s", req.Username)
		sendLoginError(w, "Invalid username or password")
		return
	}

	// Проверяем пароль с хэшем
	if !CheckPasswordHash(req.Password, user.Password) {
		log.Printf("❌ Неверный пароль для пользователя: %s", req.Username)
		sendLoginError(w, "Invalid username or password")
		return
	}

	// ГЕНЕРИРУЕМ JWT ТОКЕН
	token, err := GenerateJWT(user.ID, user.Login)
	if err != nil {
		log.Printf("❌ Ошибка генерации токена: %v", err)
		sendLoginError(w, "Authentication error")
		return
	}

	// Успешный вход
	response := map[string]interface{}{
		"success": true,
		"message": "Login successful",
		"token":   token, // ДОБАВЛЯЕМ ТОКЕН В ОТВЕТ
		"user": map[string]interface{}{
			"id":       user.ID,
			"username": user.Login,
			"email":    user.Email,
			"balance":  user.Balance,
			"role":     user.Role,
		},
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(response)
	log.Printf("✅ Успешный вход пользователя: %s (ID: %d)", req.Username, user.ID)
}

func sendLoginError(w http.ResponseWriter, message string) {
	response := map[string]interface{}{
		"success": false,
		"message": message,
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusBadRequest)
	json.NewEncoder(w).Encode(response)
}

func DebugUserInfo(userID int) {
	var username, role, email string
	err := DB.QueryRow("SELECT Login, Role, Email FROM Users WHERE ID = ?", userID).Scan(&username, &role, &email)
	if err != nil {
		log.Printf("❌ Ошибка получения информации о пользователе %d: %v", userID, err)
		return
	}
	log.Printf("🔍 Информация о пользователе: ID=%d, Username=%s, Role=%s, Email=%s", userID, username, role, email)
}
func DebugHandler(w http.ResponseWriter, r *http.Request) {
	response := map[string]interface{}{
		"status":    "server_is_running",
		"timestamp": time.Now(),
		"endpoints": map[string]string{
			"register": "/api/register",
			"login":    "/api/login",
		},
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(response)
}

func main() {
	err := InitDB()
	if err != nil {
		log.Fatal("❌ Database initialization error:", err)
	}
	defer DB.Close()

	r := mux.NewRouter()

	projectRoot := "C:/Users/maxim/Desktop/app 2"
	staticDir := filepath.Join(projectRoot, "frontend/public")
	htmlPath := filepath.Join(projectRoot, "frontend/public/marketplace.html")

	// Статические файлы
	r.PathPrefix("/static/").Handler(http.StripPrefix("/static/", http.FileServer(http.Dir(staticDir))))

	// API маршруты - ИСПРАВЛЕННЫЕ:
	r.HandleFunc("/api/accounts", GetAccountsHandler).Methods("GET")                // ← ПОЛУЧЕНИЕ ВСЕХ АККАУНТОВ
	r.HandleFunc("/api/accounts", CreateAccountHandler).Methods("POST", "OPTIONS")  // СОЗДАНИЕ АККАУНТА
	r.HandleFunc("/api/account", GetAccountHandler).Methods("GET")                  // ← ПОЛУЧЕНИЕ ОДНОГО АККАУНТА (по ID)
	r.HandleFunc("/api/account", DeleteAccountHandler).Methods("DELETE", "OPTIONS") // УДАЛЕНИЕ АККАУНТА
	r.HandleFunc("/api/register", RegisterHandler).Methods("POST", "OPTIONS")
	r.HandleFunc("/api/login", LoginHandler).Methods("POST", "OPTIONS")
	r.HandleFunc("/api/my-accounts", GetMyAccountsHandler).Methods("GET") // Новый маршрут
	r.HandleFunc("/api/account-owner", GetAccountOwnerHandler).Methods("GET")
	r.HandleFunc("/api/debug", DebugHandler).Methods("GET")
	r.HandleFunc("/api/chat-partners", GetChatPartnersHandler).Methods("GET")
	r.HandleFunc("/api/messages", GetMessagesHandler).Methods("GET") // Новый
	r.HandleFunc("/api/messages", SendMessageHandler).Methods("POST", "OPTIONS")

	// Главная страница
	r.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		http.ServeFile(w, r, htmlPath)
	})

	fmt.Println("🚀 Server started on http://localhost:1030")
	fmt.Println("📝 Register: POST http://localhost:1030/api/register")
	fmt.Println("🔐 Login: POST http://localhost:1030/api/login")
	fmt.Println("📦 Accounts: GET http://localhost:1030/api/accounts")
	fmt.Println("🔧 Debug: GET http://localhost:1030/api/debug")

	log.Fatal(http.ListenAndServe(":1030", r))
}

//5090
