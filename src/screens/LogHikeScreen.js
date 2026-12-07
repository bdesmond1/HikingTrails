import React from 'react';
import Placeholder from '../components/Placeholder';

// Placeholder: real form is built in Step 12.
export default function LogHikeScreen({ route, navigation }) {
  return (
    <Placeholder
      title={`Log ${route.params.trailName}`}
      description="Coming in Step 12: date, photo, star rating, difficulty match, notes."
      params={route.params}
      actions={[
        {
          label: 'Save (goes to My Hikes)',
          onPress: () => navigation.navigate('Tabs', { screen: 'MyHikes' }),
        },
        { label: 'Cancel', onPress: () => navigation.goBack() },
      ]}
    />
  );
}
