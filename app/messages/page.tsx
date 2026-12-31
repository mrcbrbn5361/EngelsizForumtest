import { MessagesScreen } from './messages-screen';
import './messages.css';

export const dynamic = 'force-dynamic';

export default function MessagesPage() {
  // This deployment shares its database with production. Reading an existing
  // conversation is fine; creating chats, recording and sending are not.
  return <MessagesScreen readOnly={process.env.VERCEL_ENV === 'preview'} />;
}
