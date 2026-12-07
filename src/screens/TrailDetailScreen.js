import React from 'react';
import Placeholder from '../components/Placeholder';

// Placeholder: real detail is built in Step 11.
export default function TrailDetailScreen({ route, navigation }) {
  const { trailId } = route.params;
  return (
    <Placeholder
      title="Trail Detail"
      description="Coming in Step 11: everything TrailAPI has about this trail."
      params={route.params}
      actions={[
        {
          label: 'Log This Hike',
          onPress: () =>
            navigation.navigate('LogHike', {
              trailId,
              trailName: 'Sample Trail',
              listedDifficulty: 'Intermediate',
            }),
        },
      ]}
    />
  );
}
