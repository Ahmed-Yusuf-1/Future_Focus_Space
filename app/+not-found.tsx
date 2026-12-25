import { Redirect } from 'expo-router';

/** A link to a page that does not exist opens the start instead of an error. */
export default function NotFound() {
  return <Redirect href="/" />;
}
