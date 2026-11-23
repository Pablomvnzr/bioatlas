import React from 'react';
import { Image, View } from 'react-native';
import { Text } from './Theme';

export default function Brand() {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <Image
        source={require('../assets/bioatlas-icon.png')}
        accessibilityLabel="Cisne de cuello negro"
        style={{ width: 52, height: 52, borderRadius: 14 }}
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
