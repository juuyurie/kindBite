# Community API Endpoints for advancedDP Backend

This document outlines the API endpoints needed to support the interactive community features in your KindBite app.

## Base URL
```
http://192.168.1.119:5001/api
```

## Authentication
All endpoints require a valid JWT token in the Authorization header:
```
Authorization: Bearer <jwt_token>
```

## Events Endpoints

### GET /community/events
Get all community events
- **Response**: Array of event objects
- **Status**: 200 OK

### POST /community/events
Create a new event
- **Body**: 
  ```json
  {
    "title": "Event Title",
    "description": "Event description",
    "date": "MM/DD/YYYY",
    "time": "HH:MM AM/PM",
    "location": "Event location",
    "category": "Event category",
    "maxAttendees": 100,
    "organizer": "Organizer name"
  }
  ```
- **Response**: Created event object
- **Status**: 201 Created

### POST /community/events/:eventId/join
Join an event
- **Response**: Updated event object
- **Status**: 200 OK

### POST /community/events/:eventId/leave
Leave an event
- **Response**: Updated event object
- **Status**: 200 OK

## Groups Endpoints

### GET /community/groups
Get all community groups
- **Response**: Array of group objects
- **Status**: 200 OK

### POST /community/groups
Create a new group
- **Body**:
  ```json
  {
    "name": "Group name",
    "description": "Group description",
    "category": "Group category",
    "isPrivate": false
  }
  ```
- **Response**: Created group object
- **Status**: 201 Created

### POST /community/groups/:groupId/join
Join a group
- **Response**: Updated group object
- **Status**: 200 OK

### POST /community/groups/:groupId/leave
Leave a group
- **Response**: Updated group object
- **Status**: 200 OK

## Data Models

### Event Object
```json
{
  "id": "unique_id",
  "title": "Event Title",
  "description": "Event description",
  "date": "MM/DD/YYYY",
  "time": "HH:MM AM/PM",
  "location": "Event location",
  "attendees": 45,
  "maxAttendees": 100,
  "image": "image_url",
  "category": "Event category",
  "organizer": "Organizer name",
  "isJoined": false,
  "createdAt": "ISO_date_string"
}
```

### Group Object
```json
{
  "id": "unique_id",
  "name": "Group name",
  "description": "Group description",
  "members": 156,
  "image": "image_url",
  "isJoined": false,
  "category": "Group category",
  "isPrivate": false,
  "createdAt": "ISO_date_string",
  "lastActivity": "ISO_date_string"
}
```

## Implementation Notes

1. **Database Schema**: Create collections/tables for `events` and `groups`
2. **User Relationships**: Track which users have joined events/groups
3. **Real-time Updates**: Consider implementing WebSocket for live updates
4. **Image Handling**: Store image URLs or implement file upload
5. **Validation**: Validate input data and user permissions
6. **Error Handling**: Return appropriate HTTP status codes and error messages

## Sample MongoDB Schema (if using MongoDB)

### Events Collection
```javascript
{
  _id: ObjectId,
  title: String,
  description: String,
  date: String,
  time: String,
  location: String,
  attendees: [ObjectId], // Array of user IDs
  maxAttendees: Number,
  image: String,
  category: String,
  organizer: ObjectId, // Reference to user
  createdAt: Date
}
```

### Groups Collection
```javascript
{
  _id: ObjectId,
  name: String,
  description: String,
  members: [ObjectId], // Array of user IDs
  image: String,
  category: String,
  isPrivate: Boolean,
  createdAt: Date,
  lastActivity: Date
}
```

## Testing

Test the endpoints using tools like:
- Postman
- cURL
- Thunder Client (VS Code extension)

Example cURL command:
```bash
curl -X POST http://192.168.1.119:5001/api/community/events \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <your_jwt_token>" \
  -d '{
    "title": "Test Event",
    "description": "Test description",
    "date": "12/25/2024",
    "time": "2:00 PM",
    "location": "Test Location",
    "category": "Test",
    "maxAttendees": 50,
    "organizer": "Test User"
  }'
```

## Next Steps

1. Implement these endpoints in your advancedDP backend
2. Test each endpoint thoroughly
3. Update the frontend to handle real API responses
4. Add error handling and loading states
5. Implement real-time updates if needed
