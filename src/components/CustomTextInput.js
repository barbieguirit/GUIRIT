import { Text, View, TextInput } from 'react-native'; // ✅ NO gesture-handler

const CustomTextInput = ({
  placeholder,
  label,
  labelStyle,
  value,
  containerStyle,
  textStyle,
  onChangeText,
  secureTextEntry,
  keyboardType,
  onFocus,
  onBlur,
  placeholderTextColor,
}) => {
  return (
    <View style={containerStyle}>
      {label && <Text style={labelStyle}>{label}</Text>}
      <TextInput
        placeholder={placeholder}
        value={value}
        onChangeText={onChangeText}
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        onFocus={onFocus}
        onBlur={onBlur}
        style={textStyle}
        placeholderTextColor={placeholderTextColor || '#999'}
      />
    </View>
  );
};

export default CustomTextInput;