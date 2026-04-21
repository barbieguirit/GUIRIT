import { useNavigation } from '@react-navigation/native';
import React from 'react';  
import { Image, Text, TouchableOpacity, View, Alert } from 'react-native';
import { useDispatch } from 'react-redux';
import { IMG, ROUTES } from '../utils';
import { userLogout } from '../app/reducers/auth';

const HomeScreen = () => {
  const navigation = useNavigation();
  const dispatch = useDispatch();

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: () => {
            dispatch(userLogout()); // ✅ navigator will auto-switch to Login screen
          },
        },
      ]
    );
  };

  return (
    <View
      style={{
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      <Image
        source={{
          uri: IMG.LOGO,
        }}
        style={{
          width: 200,
          height: 200,
        }}
      />
      <Text>HomeScreen</Text>

      <TouchableOpacity
        onPress={() => {
          navigation.navigate(ROUTES.PROFILE);
        }}
      >
        <View
          style={{
            padding: 20,
            backgroundColor: 'green',
            borderRadius: 20,
            marginBottom: 20,
          }}
        >
          <Text style={{ fontSize: 40, color: 'white' }}>
            GO TO PROFILE SCREEN
          </Text>
        </View>
      </TouchableOpacity>

      {/* Logout Button */}
      <TouchableOpacity onPress={handleLogout}>
        <View
          style={{
            padding: 20,
            backgroundColor: '#C25C74',
            borderRadius: 20,
          }}
        >
          <Text style={{ fontSize: 24, color: 'white' }}> LOGOUT
          </Text>
        </View>
      </TouchableOpacity>

    </View>
  );
};

export default HomeScreen;

