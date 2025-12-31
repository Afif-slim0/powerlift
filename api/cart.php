<?php
require_once 'config.php';

// Enable CORS
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With");
header("Content-Type: application/json");

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Start session for guest users
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

$method = $_SERVER['REQUEST_METHOD'];

// Get input data
$input = json_decode(file_get_contents('php://input'), true);
if (empty($input) && $method === 'GET') {
    $input = $_GET;
}

// Helper function to send JSON response
function sendResponse($success, $message = '', $data = []) {
    $response = ['success' => $success];
    if ($message) $response['message'] = $message;
    if ($data) $response = array_merge($response, $data);
    echo json_encode($response);
    exit();
}

try {
    $db = getDB();
    
    if ($method == 'GET') {
        // Get cart items
        $sessionId = isset($_GET['session_id']) ? $_GET['session_id'] : (isset($_COOKIE['session_id']) ? $_COOKIE['session_id'] : null);
        $userId = isset($_GET['user_id']) ? $_GET['user_id'] : null;
        
        if (!$sessionId && !$userId) {
            // Create a new session ID for guest
            $sessionId = 'guest_' . uniqid();
            setcookie('session_id', $sessionId, time() + (86400 * 30), "/"); // 30 days
        }
        
        $query = "SELECT c.*, p.name, p.description, p.price, p.category, p.image_url 
                  FROM cart c 
                  JOIN products p ON c.product_id = p.id 
                  WHERE 1=1";
        
        $params = [];
        
        if ($userId) {
            $query .= " AND (c.user_id = ? OR c.session_id = ?)";
            $params[] = $userId;
            $params[] = $sessionId;
        } elseif ($sessionId) {
            $query .= " AND c.session_id = ?";
            $params[] = $sessionId;
        } else {
            sendResponse(true, 'Cart is empty', [
                'cartItems' => [],
                'summary' => [
                    'subtotal' => 0,
                    'tax' => 0,
                    'shipping' => 0,
                    'total' => 0,
                    'itemCount' => 0
                ],
                'session_id' => $sessionId
            ]);
        }
        
        $query .= " ORDER BY c.added_at DESC";
        
        $stmt = $db->prepare($query);
        $stmt->execute($params);
        $cartItems = $stmt->fetchAll();
        
        // Calculate totals
        $subtotal = 0;
        foreach ($cartItems as $item) {
            $subtotal += $item['price'] * $item['quantity'];
        }
        $tax = $subtotal * 0.08;
        $shipping = $subtotal > 100 ? 0 : 9.99;
        $total = $subtotal + $tax + $shipping;
        
        sendResponse(true, 'Cart retrieved successfully', [
            'cartItems' => $cartItems,
            'summary' => [
                'subtotal' => round($subtotal, 2),
                'tax' => round($tax, 2),
                'shipping' => round($shipping, 2),
                'total' => round($total, 2),
                'itemCount' => count($cartItems)
            ],
            'session_id' => $sessionId
        ]);
    }
    
    elseif ($method == 'POST') {
        $action = $input['action'] ?? '';
        
        if ($action == 'add') {
            $productId = $input['product_id'] ?? null;
            $quantity = $input['quantity'] ?? 1;
            $userId = $input['user_id'] ?? null;
            $sessionId = $input['session_id'] ?? (isset($_COOKIE['session_id']) ? $_COOKIE['session_id'] : null);
            
            if (!$productId) {
                sendResponse(false, 'Product ID is required');
            }
            
            if (!$sessionId) {
                $sessionId = 'guest_' . uniqid();
                setcookie('session_id', $sessionId, time() + (86400 * 30), "/");
            }
            
            // Check if product exists
            $productStmt = $db->prepare("SELECT * FROM products WHERE id = ?");
            $productStmt->execute([$productId]);
            $product = $productStmt->fetch();
            
            if (!$product) {
                sendResponse(false, 'Product not found');
            }
            
            // Check if item already in cart
            $checkStmt = $db->prepare("SELECT * FROM cart WHERE product_id = ? AND (user_id = ? OR session_id = ?)");
            $checkStmt->execute([$productId, $userId, $sessionId]);
            $existingItem = $checkStmt->fetch();
            
            if ($existingItem) {
                // Update quantity
                $updateStmt = $db->prepare("UPDATE cart SET quantity = quantity + ? WHERE id = ?");
                $updateStmt->execute([$quantity, $existingItem['id']]);
                sendResponse(true, 'Item quantity updated in cart');
            } else {
                // Add new item
                $insertStmt = $db->prepare("INSERT INTO cart (user_id, session_id, product_id, quantity) VALUES (?, ?, ?, ?)");
                $insertStmt->execute([$userId, $sessionId, $productId, $quantity]);
                sendResponse(true, 'Item added to cart successfully');
            }
        }
        
        elseif ($action == 'update') {
            $cartId = $input['cart_id'] ?? null;
            $quantity = $input['quantity'] ?? 1;
            
            if (!$cartId) {
                sendResponse(false, 'Cart item ID is required');
            }
            
            if ($quantity <= 0) {
                // Remove item
                $deleteStmt = $db->prepare("DELETE FROM cart WHERE id = ?");
                $deleteStmt->execute([$cartId]);
                sendResponse(true, 'Item removed from cart');
            } else {
                // Update quantity
                $updateStmt = $db->prepare("UPDATE cart SET quantity = ? WHERE id = ?");
                $updateStmt->execute([$quantity, $cartId]);
                sendResponse(true, 'Quantity updated successfully');
            }
        }
        
        elseif ($action == 'remove') {
            $cartId = $input['cart_id'] ?? null;
            
            if (!$cartId) {
                sendResponse(false, 'Cart item ID is required');
            }
            
            $deleteStmt = $db->prepare("DELETE FROM cart WHERE id = ?");
            $deleteStmt->execute([$cartId]);
            sendResponse(true, 'Item removed from cart');
        }
        
        elseif ($action == 'clear') {
            $userId = $input['user_id'] ?? null;
            $sessionId = $input['session_id'] ?? (isset($_COOKIE['session_id']) ? $_COOKIE['session_id'] : null);
            
            if ($userId) {
                $stmt = $db->prepare("DELETE FROM cart WHERE user_id = ? OR session_id = ?");
                $stmt->execute([$userId, $sessionId]);
            } elseif ($sessionId) {
                $stmt = $db->prepare("DELETE FROM cart WHERE session_id = ?");
                $stmt->execute([$sessionId]);
            }
            
            sendResponse(true, 'Cart cleared successfully');
        }
        
        else {
            sendResponse(false, 'Invalid action');
        }
    }
    
    elseif ($method == 'DELETE') {
        parse_str(file_get_contents("php://input"), $deleteData);
        $cartId = $deleteData['cart_id'] ?? null;
        
        if (!$cartId) {
            sendResponse(false, 'Cart item ID is required');
        }
        
        $deleteStmt = $db->prepare("DELETE FROM cart WHERE id = ?");
        $deleteStmt->execute([$cartId]);
        sendResponse(true, 'Item removed from cart');
    }
    
    else {
        sendResponse(false, 'Method not allowed');
    }
    
} catch (PDOException $e) {
    sendResponse(false, 'Database error: ' . $e->getMessage());
} catch (Exception $e) {
    sendResponse(false, 'Server error: ' . $e->getMessage());
}
?>