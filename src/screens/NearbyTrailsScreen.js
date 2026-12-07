import React from 'react';
import Placeholder from '../components/Placeholder';

// Placeholder: real list is built in Step 10.
export default function NearbyTrailsScreen({ navigation }) {
  return (
    <Placeholder
      title="Nearby Trails"
      description="Coming in Step 10: trails near you, radius picker, pull to refresh, double tap to favorite."
      actions={[
        {
          label: 'Open a sample trail',
          onPress: () => navigation.navigate('TrailDetail', { trailId: '12345' }),
        },
      ]}
    />
  );
}
