# KindBite - Food Sharing App

KindBite is a mobile application designed to help community members share surplus food with others nearby, reducing food waste and fostering a sharing economy.

## Features

### 🍽️ Food Sharing
- **Post Food Items**: Share surplus food with detailed descriptions, photos, and pickup information
- **Browse Listings**: Discover available food items in your area
- **Search & Filter**: Find specific food items by category, location, or keywords
- **Food Categories**: Organize food by type (Baked Goods, Desserts, Produce, etc.)

### 💬 Messaging System
- **In-App Messaging**: Communicate directly with food donors/recipients
- **Request Management**: Send and manage food requests
- **Real-time Updates**: Get notified about new messages and request status changes

### 👤 User Management
- **User Authentication**: Secure login and registration system
- **Profile Management**: View your food posts and manage requests
- **Location-based**: Connect with users in your local area

### 📱 User Experience
- **Modern UI**: Clean, intuitive interface with green theme
- **Responsive Design**: Works across different screen sizes
- **Loading States**: Smooth user experience with loading indicators
- **Error Handling**: Comprehensive error messages and validation

## Tech Stack

- **Frontend**: React Native
- **Navigation**: React Navigation (Stack & Bottom Tabs)
- **State Management**: React Hooks (useState, useEffect)
- **Services**: Mock services for authentication, food management, and messaging
- **Styling**: React Native StyleSheet

## Project Structure

```
kindbite/
├── App.js                          # Main app component
├── package.json                    # Dependencies and scripts
├── src/
│   ├── components/                 # Reusable UI components
│   │   ├── FoodCard.jsx           # Food item display card
│   │   ├── MessageBubble.jsx      # Chat message component
│   │   └── RequestButton.jsx      # Food request button
│   ├── navigation/                 # Navigation configuration
│   │   └── AppNavigator.jsx       # Main navigation setup
│   ├── screens/                    # App screens
│   │   ├── HomeScreen.jsx         # Food feed and map tabs
│   │   ├── LoginScreen.jsx        # User authentication
│   │   ├── SignupScreen.jsx       # User registration
│   │   ├── PostFoodScreen.jsx     # Create food listings
│   │   ├── FoodDetailScreen.jsx   # Food item details
│   │   ├── MessagesScreen.jsx     # Chat conversations
│   │   └── ProfileScreen.jsx      # User profile and management
│   ├── services/                   # Business logic and API calls
│   │   ├── authService.js         # Authentication operations
│   │   ├── foodService.js         # Food listing management
│   │   └── messagingService.js    # Messaging functionality
│   └── utils/                      # Utility functions
│       ├── constants.js           # App constants
│       └── helpers.js             # Helper functions
```

## Getting Started

### Prerequisites
- Node.js (v14 or higher)
- npm or yarn
- React Native development environment

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd kindbite
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the development server**
   ```bash
   npm start
   ```

4. **Run on device/simulator**
   ```bash
   # For iOS
   npm run ios
   
   # For Android
   npm run android
   ```

## Usage

### Demo Account
You can use the demo account to test the app:
- **Email**: demo@kindbite.com
- **Password**: password123

### Key Features Walkthrough

1. **Authentication**
   - Register a new account or login with existing credentials
   - Demo account available for quick testing

2. **Browse Food**
   - View available food items in the main feed
   - Search for specific items using the search bar
   - Filter by location and category

3. **Post Food**
   - Tap the "Post" tab to create a new food listing
   - Add photos, descriptions, and pickup details
   - Set expiry dates and categories

4. **Request Food**
   - Tap on any food item to view details
   - Send a request with a personalized message
   - Track request status in your profile

5. **Messaging**
   - Communicate with food donors/recipients
   - View conversation history
   - Send and receive real-time messages

6. **Profile Management**
   - View your food posts and manage requests
   - Accept or reject incoming requests
   - Delete your food listings

## Mock Data

The app currently uses mock data for demonstration purposes:

### Sample Food Items
- Homemade Pizza (Downtown)
- Chocolate Cake (Midtown)
- Fresh Vegetables (Uptown)

### Sample Users
- Demo User (demo@kindbite.com)
- John Doe
- Jane Smith

## Future Enhancements

### Planned Features
- **Real Backend Integration**: Replace mock services with actual API calls
- **Push Notifications**: Real-time notifications for messages and requests
- **Image Upload**: Actual photo upload functionality
- **Location Services**: GPS-based location detection
- **Map Integration**: Interactive map showing nearby food items
- **Rating System**: User ratings and reviews
- **Food Safety Guidelines**: Educational content about food sharing safety

### Technical Improvements
- **State Management**: Implement Redux or Context API for better state management
- **Offline Support**: Cache data for offline usage
- **Performance Optimization**: Image optimization and lazy loading
- **Testing**: Unit and integration tests
- **CI/CD**: Automated testing and deployment

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For support and questions, please open an issue in the repository or contact the development team.

---

**KindBite** - Making food sharing simple and sustainable! 🌱
