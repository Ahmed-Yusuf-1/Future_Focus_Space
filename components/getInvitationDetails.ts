import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase/firebaseConfig';

export const getInvitationDetails = async (inviteId: string) => {
  // Resolve the invitation document directly by id.
  const inviteRef = doc(db, "invitations", inviteId);

  try {
    // Fetch the latest server-cached snapshot for this invitation.
    const snapshot = await getDoc(inviteRef);

    // Return payload when found, otherwise signal missing invite with null.
    if (snapshot.exists()) {
       return snapshot.data(); 
    } else {
      console.log("No such document!");
      return null;
    }
  } catch (error) {
    console.error("Error fetching invite:", error);
    return null;
  }
};