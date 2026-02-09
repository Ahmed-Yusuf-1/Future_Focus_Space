/**
 * Index Page Component
 * 
 * This is the app's entry point/landing page.
 * It immediately redirects to the signin page as a fallback.
 * 
 * Note: In practice, the root _layout.tsx handles authentication-based
 * routing, so this redirect serves as a default fallback behavior.
 * The actual navigation logic in _layout.tsx may redirect users to:
 * - /signin if not authenticated
 * - /(tabs)/main if authenticated
 */

// Redirect component for declarative navigation
import { Redirect } from 'expo-router';

export default function Index() {
    // Default redirect to signin page
    // The root layout's auth logic will override this if user is authenticated
    return <Redirect href="/signin" />;
}