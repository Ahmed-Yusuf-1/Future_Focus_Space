import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase/firebaseConfig';

export const getInvitationDetails = async (inviteId: string) => {
  // 1. Create the reference (You got this part!)
  const inviteRef = doc(db, "invitations", inviteId);

  try {
    // 2. Fetch the snapshot
    const snapshot = await getDoc(inviteRef);

    // 3. Check if it exists and return data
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