import React from 'react';
import { Image, View } from 'react-native';
import { Text } from './Theme';

export default function Brand() {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <Image
        source={require('../assets/bioatlas-coipo.jpg')}
        accessibilityLabel="Coipo, símbolo de BioAtlas"
        resizeMode="contain"
        style={{ width: 56, height: 56, borderRadius: 28 }}
      />
      <Text
        accessibilityRole="header"
        style={{ fontSize: 36, fontWeight: '800', letterSpacing: -1 }}
      >
        BioAtlas
      </Text>
    </View>
  );
}
