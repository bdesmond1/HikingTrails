import React from 'react';
import Placeholder from '../components/Placeholder';

// Placeholder: real form is built in Step 9.
export default function OnboardingScreen({ navigation }) {
  return (
    <Placeholder
      title="Welcome to HikeTrails"
      description="Coming in Step 9: first name, last name, age, experience level, and location access."
      actions={[
        {
          label: 'Continue (no profile saved yet)',
          // reset so Back can't return to onboarding
          onPress: () => navigation.reset({ index: 0, routes: [{ name: 'Tabs' }] }),
        },
      ]}
    />
  );
}
