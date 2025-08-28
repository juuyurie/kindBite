import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../utils/constants';

const CreateGroupModal = ({ visible, onClose, onSubmit }) => {
  const [groupData, setGroupData] = useState({
    name: '',
    description: '',
    category: '',
    isPrivate: false,
  });

  const [errors, setErrors] = useState({});

  const categories = [
    'Sustainability',
    'Gardening',
    'Food Sharing',
    'Nutrition',
    'Local Food',
    'Social',
    'Other'
  ];

  const validateForm = () => {
    const newErrors = {};
    
    if (!groupData.name.trim()) newErrors.name = 'Group name is required';
    if (!groupData.description.trim()) newErrors.description = 'Description is required';
    if (!groupData.category.trim()) newErrors.category = 'Category is required';
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = () => {
    if (validateForm()) {
      onSubmit({
        ...groupData,
        createdAt: new Date().toISOString(),
        members: 1, // Creator is the first member
        lastActivity: new Date().toISOString(),
      });
      handleClose();
    }
  };

  const handleClose = () => {
    setGroupData({
      name: '',
      description: '',
      category: '',
      isPrivate: false,
    });
    setErrors({});
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={handleClose}
    >
      <View style={styles.overlay}>
        <View style={styles.modalContainer}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Create New Group</Text>
            <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={Colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* Group Name */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Group Name *</Text>
              <TextInput
                style={[styles.input, errors.name && styles.inputError]}
                value={groupData.name}
                onChangeText={(text) => setGroupData({ ...groupData, name: text })}
                placeholder="Enter group name"
                placeholderTextColor={Colors.textSecondary}
              />
              {errors.name && <Text style={styles.errorText}>{errors.name}</Text>}
            </View>

            {/* Description */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Description *</Text>
              <TextInput
                style={[styles.textArea, errors.description && styles.inputError]}
                value={groupData.description}
                onChangeText={(text) => setGroupData({ ...groupData, description: text })}
                placeholder="Describe your group"
                placeholderTextColor={Colors.textSecondary}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
              />
              {errors.description && <Text style={styles.errorText}>{errors.description}</Text>}
            </View>

            {/* Category */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Category *</Text>
              <View style={styles.categoryContainer}>
                {categories.map((category) => (
                  <TouchableOpacity
                    key={category}
                    style={[
                      styles.categoryChip,
                      groupData.category === category && styles.categoryChipSelected
                    ]}
                    onPress={() => setGroupData({ ...groupData, category })}
                  >
                    <Text style={[
                      styles.categoryChipText,
                      groupData.category === category && styles.categoryChipTextSelected
                    ]}>
                      {category}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              {errors.category && <Text style={styles.errorText}>{errors.category}</Text>}
            </View>

            {/* Privacy Setting */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Privacy Setting</Text>
              <View style={styles.privacyContainer}>
                <TouchableOpacity
                  style={[
                    styles.privacyOption,
                    !groupData.isPrivate && styles.privacyOptionSelected
                  ]}
                  onPress={() => setGroupData({ ...groupData, isPrivate: false })}
                >
                  <Ionicons 
                    name="globe-outline" 
                    size={20} 
                    color={!groupData.isPrivate ? Colors.white : Colors.textSecondary} 
                  />
                  <Text style={[
                    styles.privacyOptionText,
                    !groupData.isPrivate && styles.privacyOptionTextSelected
                  ]}>
                    Public
                  </Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={[
                    styles.privacyOption,
                    groupData.isPrivate && styles.privacyOptionSelected
                  ]}
                  onPress={() => setGroupData({ ...groupData, isPrivate: true })}
                >
                  <Ionicons 
                    name="lock-closed-outline" 
                    size={20} 
                    color={groupData.isPrivate ? Colors.white : Colors.textSecondary} 
                  />
                  <Text style={[
                    styles.privacyOptionText,
                    groupData.isPrivate && styles.privacyOptionTextSelected
                  ]}>
                    Private
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>

          {/* Footer */}
          <View style={styles.footer}>
            <TouchableOpacity style={styles.cancelButton} onPress={handleClose}>
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.createButton} onPress={handleSubmit}>
              <Text style={styles.createButtonText}>Create Group</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Colors.text,
  },
  closeButton: {
    padding: 5,
  },
  content: {
    padding: 20,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: Colors.text,
    backgroundColor: Colors.white,
  },
  textArea: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: Colors.text,
    backgroundColor: Colors.white,
    height: 100,
  },
  inputError: {
    borderColor: Colors.error,
  },
  errorText: {
    color: Colors.error,
    fontSize: 14,
    marginTop: 5,
  },
  categoryContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  categoryChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: Colors.lightGray,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  categoryChipSelected: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  categoryChipText: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: '500',
  },
  categoryChipTextSelected: {
    color: Colors.white,
  },
  privacyContainer: {
    flexDirection: 'row',
    gap: 15,
  },
  privacyOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.white,
    gap: 8,
  },
  privacyOptionSelected: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  privacyOptionText: {
    color: Colors.textSecondary,
    fontSize: 14,
    fontWeight: '500',
  },
  privacyOptionTextSelected: {
    color: Colors.white,
  },
  footer: {
    flexDirection: 'row',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    gap: 15,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 15,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: Colors.text,
    fontSize: 16,
    fontWeight: '600',
  },
  createButton: {
    flex: 1,
    paddingVertical: 15,
    borderRadius: 8,
    backgroundColor: Colors.primary,
    alignItems: 'center',
  },
  createButtonText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: '600',
  },
});

export default CreateGroupModal;
