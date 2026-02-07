import {View, Text, StyleSheet, Image, ScrollView, Modal, TextInput, AppState, TouchableOpacity, Animated, Pressable} from 'react-native'
import { LinearGradient } from 'expo-linear-gradient';
import { ThreeDButton } from './(tabs)/main';
import Entypo from '@expo/vector-icons/Entypo';
import LottieView from 'lottie-react-native'
import { usePomodoro, isAppSessionActive } from '@/components/usePomodoro';
import { Ionicons } from '@expo/vector-icons';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { auth } from '@/firebase/firebaseConfig';
import {addDoc, getDoc, query, collection, where, onSnapshot, updateDoc, doc} from 'firebase/firestore';
import { db } from '@/firebase/firebaseConfig';
import { useEffect, useState, useRef } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { getInvitationDetails } from '@/components/getInvitationDetails';
import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { barColor } from './(tabs)/main';

interface Invitation {
  senderEmail: string;  
  receiverEmail: string; 
  status: 'pending' | 'accepted' | 'rejected';
  createdAt: number;  
};

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true, // 🔊 Play sound
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});


export default function Pomodoro(){
    const insets = useSafeAreaInsets();
    const user = auth.currentUser;
    const email = user?.email;
    const lastStatus = useRef<string | null>(null);
    const lastSyncedTime = useRef<number | null>(null);
    const isRestoringSession = useRef<boolean>(false); // Flag to prevent notifications during restoration
    const SYNC_THRESHOLD = 2000; // 2 seconds threshold for sync correction
    const params = useLocalSearchParams();
    const [currentInviteId, setCurrentInviteId] = useState(params.invite || null);
    const [open, setOpen] = useState(false);
    const [receiver, setReceiver] = useState('');
    const [error, setError] = useState('');
    const [invitations, setInvitations] = useState<any>([]);
    const [invitationData, setInvitationData] = useState<any>(null);
    const [pendingInviteId, setPendingInviteId] = useState<any>(null);
    const [isFriendReady, setIsFriendReady] = useState(false);
    const [friendName, setFriendName] = useState<string | null>(null);
    const [hostName, sethostName] = useState<string | null>(null);
    const [hasJoined, setHasJoined] = useState(false);
    const { 
        status, 
        timeLeft, 
        points,
        chosenLength, 
        setChosenLength, 
        startTimer,
        setTimeLeft,
        isPaused,
        togglePause,
        pauseTimer,
        resumeTimer,
        resetTimer
    } = usePomodoro();
    const totalDurationInput = chosenLength * 60 * 1000;
    const longbreak = 30 * 60 * 1000;
    const progress = 1 - ((timeLeft ?? longbreak) / longbreak);

    const minutesLeft = Math.floor((timeLeft ?? totalDurationInput) / 60 / 1000);
    const secondsLeft = Math.floor(((timeLeft ?? totalDurationInput) / 1000) % 60);

    const formattedMinutes = minutesLeft.toString().padStart(2, "0");
    const formattedSeconds = secondsLeft.toString().padStart(2, "0");

    const animationsList = [
        require('../assets/animations/Business team.json'),
        require('../assets/animations/Education.json'),
        require('../assets/animations/Coworkers make break.json'),
        require('../assets/animations/Girl Studying on Laptop..json'),
        require('../assets/animations/Learning.json'),
        require('../assets/animations/STudy3.json'),
        require('../assets/animations/Study.json'),
        require('../assets/animations/Teaching study Two girls with books and a skateboard..json')
    ];

    const [currentAnimation, setCurrentAnimation] = useState<any>(undefined);

    // Long-press-to-end animation
    const holdProgress = useRef(new Animated.Value(0)).current;
    const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const holdAnim = useRef<Animated.CompositeAnimation | null>(null);
    const [isHolding, setIsHolding] = useState(false);

    const onPressIn = () => {
        setIsHolding(true);
        holdProgress.setValue(0);
        holdAnim.current = Animated.timing(holdProgress, {
            toValue: 1,
            duration: 2000,
            useNativeDriver: false,
        });
        holdAnim.current.start(({ finished }) => {
            if (finished) {
                endSession();
                setIsHolding(false);
            }
        });
    };

    const onPressOut = () => {
        // Cancel the fill animation
        if (holdAnim.current) holdAnim.current.stop();
        holdProgress.setValue(0);
        setIsHolding(false);
    };

    const onTap = () => {
        // Only fire tap if we weren't holding long enough to visually matter
        handleSyncedPause();
    };

    const holdFillWidth = holdProgress.interpolate({
        inputRange: [0, 1],
        outputRange: ['0%', '100%'],
    });

    // Reset hold progress when returning to setup (new session)
    useEffect(() => {
        if (status === 'setup') {
            holdProgress.setValue(0);
            setIsHolding(false);
        }
    }, [status]);
    
    // Helper function to sync timer with Firestore data
    const syncTimerWithFirestore = async (sessionId: string) => {
        try {
            const inviteRef = doc(db, 'invitations', sessionId);
            const inviteSnap = await getDoc(inviteRef);
            
            if (inviteSnap.exists()) {
                const data = inviteSnap.data();
                
                // Sync from syncedTimeLeft if available (most accurate)
                if (data.syncedTimeLeft !== undefined && data.syncTimestamp) {
                    const networkDelay = Date.now() - data.syncTimestamp;
                    const expectedTimeLeft = data.syncedTimeLeft - networkDelay;
                    
                    if (timeLeft !== null) {
                        const timeDiff = Math.abs(timeLeft - expectedTimeLeft);
                        if (timeDiff > SYNC_THRESHOLD) {
                            console.log(`⏱️ Force sync: local=${timeLeft}ms, expected=${expectedTimeLeft}ms`);
                            setTimeLeft(Math.max(0, expectedTimeLeft));
                        }
                    }
                } 
                // Fallback to startTime calculation
                else if (data.startTime && data.chosenLength && data.status === 'started') {
                    const totalDuration = data.chosenLength * 60 * 1000;
                    const elapsed = Date.now() - data.startTime;
                    const expectedTimeLeft = Math.max(0, totalDuration - elapsed);
                    
                    if (timeLeft !== null) {
                        const timeDiff = Math.abs(timeLeft - expectedTimeLeft);
                        if (timeDiff > SYNC_THRESHOLD) {
                            console.log(`⏱️ Force sync (from startTime): local=${timeLeft}ms, expected=${expectedTimeLeft}ms`);
                            setTimeLeft(expectedTimeLeft);
                        }
                    }
                }
            }
        } catch (e) {
            console.error("Error syncing timer:", e);
        }
    };

    // Restore session connection on component mount
    useEffect(() => {
        const restoreSessionConnection = async () => {
            isRestoringSession.current = true; // Mark that we're restoring
            try {
                // Skip restoration if app was freshly started (killed and reopened)
                // The usePomodoro hook clears session data on fresh start
                if (!isAppSessionActive()) {
                    console.log("🚫 Fresh app start - skipping session restoration");
                    return;
                }
                
                const activeSessionId = await AsyncStorage.getItem('activeSessionId');
                const userRole = await AsyncStorage.getItem('userRole');
                
                if (activeSessionId && userRole) {
                    // Verify the session is still valid in Firestore
                    const inviteRef = doc(db, 'invitations', activeSessionId);
                    const inviteSnap = await getDoc(inviteRef);
                    
                    if (inviteSnap.exists()) {
                        const data = inviteSnap.data();
                        
                        // Only restore if session is in an active state
                        if (data.status === 'accepted' || data.status === 'started' || data.status === 'paused') {
                            console.log(`🔄 Restoring session connection as ${userRole}`);
                            
                            if (userRole === 'host') {
                                setPendingInviteId(activeSessionId);
                                setFriendName(data.receiverName || null);
                                
                                // Restore friend ready state based on session status
                                if (data.status === 'started' || data.status === 'paused') {
                                    setIsFriendReady(true);
                                } else if (data.status === 'accepted') {
                                    setIsFriendReady(true);
                                }
                            } else if (userRole === 'guest') {
                                setCurrentInviteId(activeSessionId);
                                sethostName(data.senderName || null);
                                
                                // Restore joined state based on session status
                                if (data.status === 'started' || data.status === 'paused' || data.status === 'accepted') {
                                    setHasJoined(true);
                                }
                            }
                            
                            // Restore lastStatus for proper notification tracking
                            if (data.status) {
                                lastStatus.current = data.status;
                            }
                            
                            // Sync timer immediately on restoration
                            if (data.status === 'started' || data.status === 'paused') {
                                await syncTimerWithFirestore(activeSessionId);
                            }
                        } else {
                            // Session ended or invalid - clean up
                            console.log("🧹 Session no longer active, cleaning up.");
                            await AsyncStorage.multiRemove(['activeSessionId', 'userRole', 'pauseTimeStamp']);
                        }
                    } else {
                        // Session doesn't exist - clean up
                        console.log("🧹 Session not found, cleaning up.");
                        await AsyncStorage.multiRemove(['activeSessionId', 'userRole', 'pauseTimeStamp']);
                    }
                }
            } catch (error) {
                console.error("Error restoring session connection:", error);
            } finally {
                // Clear restoration flag after a short delay to let listeners initialize
                setTimeout(() => {
                    isRestoringSession.current = false;
                }, 500);
            }
        };
        
        restoreSessionConnection();
    }, []);
    
    // Clean up stale session data on component mount
    useEffect(() => {
        const cleanupStaleData = async () => {
            // Only clean up if we don't have an active session
            if (!pendingInviteId && !currentInviteId) {
                const stalePauseTimestamp = await AsyncStorage.getItem('pauseTimeStamp');
                if (stalePauseTimestamp) {
                    console.log("Cleaning up stale session data on mount.");
                    await AsyncStorage.multiRemove(['pauseTimeStamp', 'activeSessionId', 'userRole']);
                }
            }
        };
        cleanupStaleData();
    }, []);

    useEffect(() =>{
        if (status == 'session'){
            let randomAnimation = animationsList[Math.floor(Math.random() * animationsList.length)]
        setCurrentAnimation(randomAnimation);
        }
    }, [status]);

    const handleInvite = async () =>{
        if (!receiver) return false;

        const regex = /^[a-zA-Z0-9\._]+@[a-zA-Z0-9\._]+\.[a-zA-Z0-9\._]+$/
        try{
            if(regex.test(receiver.toLowerCase().trim())){
                const docRef = await addDoc(collection(db, 'invitations'), {
                senderEmail: email,
                senderName: user?.displayName || "A Friend",
                receiverEmail: receiver.toLowerCase().trim(),
                status: 'pending',
                createdAt: Date.now(),
            });
            setOpen(false)
            setReceiver('')
            console.log("Invite sent with ID:", docRef.id);
            setPendingInviteId(docRef.id);
            // Save session info immediately so it can be restored if user navigates away
            await AsyncStorage.setItem('activeSessionId', docRef.id);
            await AsyncStorage.setItem('userRole', 'host');
            } else
                setError("Invalid Email")
        } catch (err) {
            setError(`Error ${err}`)
        }
    };

    useEffect(() => {
        if (!user?.email) return; 

        const q = query(
            collection(db, 'invitations'),
            where("receiverEmail", "==", user.email),
            where("status", "==", "pending")
        );

        const unsubscribe = onSnapshot(q, (querySnapshot) => {
            const invites: any[] = [];
            querySnapshot.forEach((doc) => {
                invites.push({
                    id: doc.id,
                    ...doc.data()
                });
            });
            setInvitations(invites);
        });

        return () => unsubscribe();
    }, [user?.email]);

    useEffect(() => {
    const fetchInvite = async () => {
      if (currentInviteId) {
        // Call our helper function
        const data = await getInvitationDetails(currentInviteId as string);
        
        if (data?.receiverEmail === user?.email) {
          console.log("Invitation loaded:", data);
          sethostName(data?.senderName)
          
          // Only show invitation popup if status is 'pending' (not yet accepted)
          // If already accepted/started/paused, the user has already joined
          if (data?.status === 'pending') {
            setInvitationData(data); // Save it to state to show popup
          }
        }
      }
    };

    fetchInvite();
  }, [currentInviteId]);

  const acceptInvitation  = async () => {
    if (!currentInviteId) return;
    
    const inviteRef = doc(db, 'invitations', currentInviteId as string);
    
    await updateDoc(inviteRef, {
        status: 'accepted',
        receiverName: user?.displayName || "A Friend"
    });
    await AsyncStorage.setItem('activeSessionId', currentInviteId as string);
    await AsyncStorage.setItem('userRole', 'guest');
    setInvitationData(null);
    setHasJoined(true);
  };

  const denyInvitation = async () => {
    if (!currentInviteId) return;

    try {
        // 1. Update Database to 'rejected' so the Host gets notified
        const inviteRef = doc(db, 'invitations', currentInviteId as string);
        await updateDoc(inviteRef, { 
            status: 'rejected' 
        });

        // 2. Clear Local State
        setInvitationData(null);
        setHasJoined(false);
        setCurrentInviteId(null);

        // 3. Clear Storage (Crucial for the "Grace Time" scenario)
        // If we don't do this, the app might try to resurrect this session again next time.
        await AsyncStorage.multiRemove(['activeSessionId', 'userRole', 'pauseTimeStamp']);
        
        console.log("Invitation denied and storage cleared.");

    } catch (error) {
        console.error("Error denying invitation:", error);
    }
  };

  

  useEffect(() => {
        if (!pendingInviteId) return;

        const inviteRef = doc(db, 'invitations', pendingInviteId);
        
        const unsubscribe = onSnapshot(inviteRef, (snapshot) => {
            const data = snapshot.data();
            const previousStatus = lastStatus.current;

            // 🔔 Notifications for status changes (check BEFORE updating lastStatus)
            // Skip notifications during session restoration to prevent duplicate alerts
            if (data?.status && previousStatus !== data.status && !isRestoringSession.current) {
                // Friend stepped away (went to background)
                if (data.status === 'paused' && data.pausedBy !== user?.email) {
                    Notifications.scheduleNotificationAsync({
                        content: {
                            title: "Friend Stepped Away",
                            body: `${data.receiverName || 'Friend'} stepped away. Session will end in 2 min.`,
                        },
                        trigger: null,
                    });
                    setIsFriendReady(false);
                }
                
                // Friend rejoined (came back from background)
                if (previousStatus === 'paused' && data.status === 'started' && data.pausedBy !== user?.email) {
                    Notifications.scheduleNotificationAsync({
                        content: {
                            title: "Friend Returned",
                            body: `${data.receiverName || 'Friend'} has rejoined the session!`,
                        },
                        trigger: null,
                    });
                    setIsFriendReady(true);
                }
            }

            // Update lastStatus AFTER checking for notifications
            if (data?.status) lastStatus.current = data.status;

            const handleStatusChange = async () => {
                if (data && data.status === 'accepted') {
                    console.log("Friend accepted! 🎉");
                    setIsFriendReady(true);
                    setFriendName(data.receiverName);
                }
                else if (data && data.status === 'started') {
                 if (!data.startTime || !data.chosenLength) return;

                 // 1. Calculate the correct time
                    const totalDuration = data.chosenLength * 60 * 1000;
                    const elapsed = Date.now() - data.startTime;
                    const secondsRemaining = totalDuration - elapsed;
                    const finalTime = Math.min(totalDuration, secondsRemaining);

                    // 2. Set the Length State (Async, so it won't be ready instantly)
                    setChosenLength(data.chosenLength);

                    // 3. Start the timer FIRST (It might try to reset to default 25, which is fine...)
                    startTimer(); 

                    // 4. Force the correct time LAST (This overwrites whatever startTimer did)
                    setTimeLeft(finalTime); 
                    
                    setIsFriendReady(true);
            }

                // 🔄 Handle synchronized pause state (for host) - manual pause button
                if (data && typeof data.isPaused === 'boolean') {
                    if (data.isPaused && data.pausedBy !== user?.email) {
                        // Friend paused - pause locally and notify
                        pauseTimer();
                        await Notifications.scheduleNotificationAsync({
                            content: {
                                title: "Session Paused",
                                body: `${data.receiverName || 'Friend'} paused the session.`,
                            },
                            trigger: null,
                        });
                    } else if (!data.isPaused && data.pausedBy === null) {
                        // Session resumed - notify if someone else resumed it
                        if (data.resumedBy && data.resumedBy !== user?.email) {
                            await Notifications.scheduleNotificationAsync({
                                content: {
                                    title: "Session Resumed",
                                    body: `${data.receiverName || 'Friend'} resumed the session.`,
                                },
                                trigger: null,
                            });
                        }
                        resumeTimer();
                        // Sync timer when session is resumed (host can also sync in case of drift)
                        if (pendingInviteId) {
                            await syncTimerWithFirestore(pendingInviteId);
                        }
                    } else if (data.pausedBy === user?.email) {
                        // I paused it - just sync local state
                        if (data.isPaused) pauseTimer();
                        else resumeTimer();
                    }
                }
                
                if (data && data.status === 'left') {
                     await Notifications.scheduleNotificationAsync({
                        content: {
                            title: "Session Alert",
                            body: `${data.receiverName || 'Friend'} has left the session.`,
                        },
                        trigger: null, 
                    });
                    setIsFriendReady(false);
                    setPendingInviteId(null);
                    // Clean up storage when friend leaves
                    await AsyncStorage.multiRemove(['activeSessionId', 'userRole', 'pauseTimeStamp']);
                }

                // 🛑 Handle session ended by friend (hold-to-end)
                if (data && data.status === 'finished') {
                    await Notifications.scheduleNotificationAsync({
                        content: {
                            title: "Session Ended",
                            body: `${data.receiverName || 'Friend'} ended the session.`,
                        },
                        trigger: null,
                    });
                    // Clean up local state
                    setIsFriendReady(false);
                    setPendingInviteId(null);
                    await AsyncStorage.multiRemove(['activeSessionId', 'userRole', 'pauseTimeStamp']);
                    await resetTimer();
                }
            }
            handleStatusChange();
        });

        return () => unsubscribe();

    }, [pendingInviteId]);

    useEffect(() => {
        if (!currentInviteId) return;

        const inviteRef = doc(db, 'invitations', currentInviteId as string);

        const unsubscribe = onSnapshot(inviteRef, (snapshot) => {
            const data = snapshot.data();
            const previousStatus = lastStatus.current;

            // 🔔 Notifications for status changes (check BEFORE updating lastStatus)
            // Skip notifications during session restoration to prevent duplicate alerts
            if (data?.status && previousStatus !== data.status && !isRestoringSession.current) {
                // Host stepped away (went to background)
                if (data.status === 'paused' && data.pausedBy !== user?.email) {
                    Notifications.scheduleNotificationAsync({
                        content: {
                            title: "Host Stepped Away",
                            body: `${data.senderName || 'Host'} stepped away. Session will end in 2 min.`,
                        },
                        trigger: null,
                    });
                    setHasJoined(false);
                }
                
                // Host rejoined (came back from background)
                if (previousStatus === 'paused' && data.status === 'started' && data.pausedBy !== user?.email) {
                    Notifications.scheduleNotificationAsync({
                        content: {
                            title: "Host Returned",
                            body: `${data.senderName || 'Host'} has rejoined the session!`,
                        },
                        trigger: null,
                    });
                    if (pendingInviteId) setIsFriendReady(true);
                    if (currentInviteId) setHasJoined(true);
                }
            }

            // Guard Clause
            if (data && 
                data.status !== 'accepted' && 
                data.status !== 'started' && 
                data.status !== 'paused' && 
                data.status !== 'left' &&
                data.status !== 'finished'
            ) {
                 return;
            }

            // Update lastStatus AFTER checking for notifications
            if (data?.status) lastStatus.current = data.status;

            const handleStatusChange = async () => {
                if (data && data.status === 'started') {
                    if (!data.startTime || !data.chosenLength) {
                        return; 
                    }
                    const totalDuration = data.chosenLength * 60 * 1000;
                    const elapsed = Date.now() - data.startTime;
                    const secondsRemaining = totalDuration - elapsed;

                    // 2. Clamp the time (Fixes the "50:02" issue)
                    // If secondsRemaining is > totalDuration, it means we haven't reached the start time yet.
                    const finalTime = Math.min(totalDuration, secondsRemaining);

                    startTimer();
                    setChosenLength(data.chosenLength);
                    
                    // 3. Set the fixed time
                    setTimeLeft(finalTime);
                    
                }

                // 🔄 Handle synchronized pause state (for guest) - manual pause button
                if (data && typeof data.isPaused === 'boolean') {
                    if (data.isPaused && data.pausedBy !== user?.email) {
                        // Host paused - pause locally and notify
                        pauseTimer();
                        await Notifications.scheduleNotificationAsync({
                            content: {
                                title: "Session Paused",
                                body: `${data.senderName || 'Host'} paused the session.`,
                            },
                            trigger: null,
                        });
                    } else if (!data.isPaused && data.pausedBy === null) {
                        // Session resumed - notify if someone else resumed it
                        if (data.resumedBy && data.resumedBy !== user?.email) {
                            await Notifications.scheduleNotificationAsync({
                                content: {
                                    title: "Session Resumed",
                                    body: `${data.senderName || 'Host'} resumed the session.`,
                                },
                                trigger: null,
                            });
                        }
                        resumeTimer();
                        // Sync timer when session is resumed
                        if (currentInviteId) {
                            await syncTimerWithFirestore(currentInviteId as string);
                        }
                    } else if (data.pausedBy === user?.email) {
                        // I paused it - just sync local state
                        if (data.isPaused) pauseTimer();
                        else resumeTimer();
                    }
                }
                
                if (data && data.status === 'left') {
                    await Notifications.scheduleNotificationAsync({
                        content: {
                            title: "Session Alert",
                            body: `${data.senderName || 'Host'} has left the session.`,
                        },
                        trigger: null,
                    });
                    setHasJoined(false);
                    setCurrentInviteId(null);
                    // Clean up storage when host leaves
                    await AsyncStorage.multiRemove(['activeSessionId', 'userRole', 'pauseTimeStamp']);
                }

                // 🛑 Handle session ended by host (hold-to-end)
                if (data && data.status === 'finished') {
                    await Notifications.scheduleNotificationAsync({
                        content: {
                            title: "Session Ended",
                            body: `${data.senderName || 'Host'} ended the session.`,
                        },
                        trigger: null,
                    });
                    // Clean up local state
                    setHasJoined(false);
                    setCurrentInviteId(null);
                    await AsyncStorage.multiRemove(['activeSessionId', 'userRole', 'pauseTimeStamp']);
                    await resetTimer();
                }
            };

            handleStatusChange();
        });

        return () => unsubscribe();
        
    }, [currentInviteId]);

    const handleStartSession = async () =>{
        if(pendingInviteId){
            // Start session WITH a friend
            const pend = doc(db, 'invitations', pendingInviteId);
        
            await updateDoc(pend, {
                status: 'started',
                startTime: Date.now() + 3000,
                chosenLength: chosenLength
            });
            await AsyncStorage.setItem('activeSessionId', pendingInviteId);
            await AsyncStorage.setItem('userRole', 'host');
        }
        
        // Always start the timer (solo or with friend)
        startTimer();
    };

    // 🔄 Timer Sync Effect - Host broadcasts time every 5 seconds
    useEffect(() => {
        // Only run if in an active session and is the host
        if (!pendingInviteId || !isFriendReady || status === 'setup' || isPaused) return;
        if (timeLeft === null) return;

        const syncInterval = setInterval(async () => {
            try {
                const inviteRef = doc(db, 'invitations', pendingInviteId);
                await updateDoc(inviteRef, {
                    syncedTimeLeft: timeLeft,
                    syncTimestamp: Date.now()
                });
            } catch (e) {
                console.error("Error syncing timer:", e);
            }
        }, 5000); // Sync every 5 seconds

        return () => clearInterval(syncInterval);
    }, [pendingInviteId, isFriendReady, status, isPaused, timeLeft]);

    // 🔄 Timer Sync Listener - Guest listens and syncs to host's time
    useEffect(() => {
        // Only run if guest has joined a session
        if (!currentInviteId || !hasJoined || status === 'setup') return;

        const inviteRef = doc(db, 'invitations', currentInviteId as string);
        
        const unsubscribe = onSnapshot(inviteRef, (snapshot) => {
            const data = snapshot.data();
            
            if (data?.syncedTimeLeft !== undefined && data?.syncTimestamp && timeLeft !== null) {
                // Calculate what the time should be now (accounting for network delay)
                const networkDelay = Date.now() - data.syncTimestamp;
                const expectedTimeLeft = data.syncedTimeLeft - networkDelay;
                
                // Check if local time differs from expected by more than threshold
                const timeDiff = Math.abs(timeLeft - expectedTimeLeft);
                
                if (timeDiff > SYNC_THRESHOLD && lastSyncedTime.current !== data.syncTimestamp) {
                    console.log(`⏱️ Timer sync correction: local=${timeLeft}ms, expected=${expectedTimeLeft}ms, diff=${timeDiff}ms`);
                    setTimeLeft(Math.max(0, expectedTimeLeft));
                    lastSyncedTime.current = data.syncTimestamp;
                }
            }
        });

        return () => unsubscribe();
    }, [currentInviteId, hasJoined, status, timeLeft]);
    
    // Track the previous app state to detect actual background->foreground transitions
    const appStateRef = useRef(AppState.currentState);
    
    useEffect(() => {
        const subscription = AppState.addEventListener('change', async (nextAppState) => {
            const previousState = appStateRef.current;
            appStateRef.current = nextAppState;
            
            // 🛑 CASE 1: Going to Background (Pause)
            // Only trigger if we're actually going from active to background
            if (previousState === 'active' && nextAppState.match(/inactive|background/)) {
                // Only set pause timestamp if we have an active session
                const InviteId = pendingInviteId || (typeof currentInviteId === 'string' ? currentInviteId : null);
                
                if (InviteId && (isFriendReady || hasJoined)) {
                    console.log("User paused the app during active session.");
                    await AsyncStorage.setItem('pauseTimeStamp', Date.now().toString());

                    // UI Cleanup
                    setIsFriendReady(false);
                    setHasJoined(false);

                    // Signal to Firestore
                    try {
                        const inviteRef = doc(db, 'invitations', InviteId);
                        await updateDoc(inviteRef, { status: 'paused', pausedBy: user?.email });
                    } catch (e) {
                        console.error("Error updating status:", e);
                    }
                }
            } 
            
            // 🟢 CASE 2: Coming Back (Resume)
            // Only trigger if we're actually coming from background to active
            else if (previousState.match(/inactive|background/) && nextAppState === 'active') {
                console.log("User is back!");

                const savedStr = await AsyncStorage.getItem('pauseTimeStamp');
                const InviteId = pendingInviteId || (typeof currentInviteId === 'string' ? currentInviteId : null);
                
                // Only process if we have both a pause timestamp AND an active session
                if (savedStr && InviteId) {
                    const savedTimestamp = Number(savedStr);
                    const diff = Date.now() - savedTimestamp;

                    // If gone > 2 minutes (120000ms)
                    if (diff > 120000) {
                        console.log("Session expired - away for too long.");
                        try {
                            const inviteRef = doc(db, 'invitations', InviteId);
                            await updateDoc(inviteRef, { status: 'left' });
                        } catch (e) {
                            console.error("Error updating status:", e);
                        }
                        setPendingInviteId(null);
                        setCurrentInviteId(null);
                        setInvitationData(null);
                        
                    } else {
                        console.log("Resuming session.");
                        try {
                            const inviteRef = doc(db, 'invitations', InviteId);
                            // Set status back to 'started' so friend knows we are back
                            await updateDoc(inviteRef, { status: 'started' }); 
                        } catch (e) {
                            console.error("Error resuming session:", e);
                        }
                        
                        // Sync timer when resuming from background
                        await syncTimerWithFirestore(InviteId);
                        
                        // Restore local UI
                        if (pendingInviteId) setIsFriendReady(true);
                        if (currentInviteId) setHasJoined(true);
                    }
                    
                    await AsyncStorage.removeItem('pauseTimeStamp');
                } else if (savedStr && !InviteId) {
                    // Clean up stale pause timestamp from previous session
                    console.log("Cleaning up stale pause timestamp.");
                    await AsyncStorage.removeItem('pauseTimeStamp');
                }
            }
        });

        return () => subscription.remove();
    }, [pendingInviteId, currentInviteId, isFriendReady, hasJoined]);



    const endSession = async () => {
    // 1. Clear Local Storage
    await AsyncStorage.multiRemove(['activeSessionId', 'userRole', 'pauseTimeStamp']);
    
    // 2. Reset State
    setPendingInviteId(null);
    setCurrentInviteId(null);
    setIsFriendReady(false);
    setHasJoined(false);
    
    // 3. Reset the timer (this also clears the persisted timer state)
    await resetTimer();
    
    // 3. Update Database (Optional, but good practice)
    const activeId = pendingInviteId || currentInviteId;
    if (activeId) {
        try {
            await updateDoc(doc(db, 'invitations', activeId), { status: 'finished' });
        } catch (e) {
            console.log("Error closing session doc:", e);
        }
    }
};

// Synchronized pause handler for shared sessions
const handleSyncedPause = async () => {
    const activeSessionId = pendingInviteId || (typeof currentInviteId === 'string' ? currentInviteId : null);
    
    // If in a shared session, sync the pause state to Firestore
    if (activeSessionId && (isFriendReady || hasJoined)) {
        try {
            const inviteRef = doc(db, 'invitations', activeSessionId);
            const newPausedState = !isPaused;
            
            // When resuming, also sync the current timeLeft to ensure both users are aligned
            const updateData: any = {
                isPaused: newPausedState,
                pausedBy: newPausedState ? user?.email : null,
                pausedAt: newPausedState ? Date.now() : null,
                resumedBy: newPausedState ? null : user?.email // Track who resumed
            };
            
            // If resuming (unpausing), sync the time as well
            if (!newPausedState && timeLeft !== null) {
                updateData.syncedTimeLeft = timeLeft;
                updateData.syncTimestamp = Date.now();
            }
            
            await updateDoc(inviteRef, updateData);
            
            // Local toggle will happen via the Firestore listener
        } catch (e) {
            console.error("Error syncing pause state:", e);
            // Fallback to local toggle if sync fails
            togglePause();
        }
    } else {
        // Solo session - just toggle locally
        togglePause();
    }
};


    return(
        <View style={{ flex: 1, backgroundColor: 'white', alignItems: 'center', justifyContent: 'center',  paddingBottom: insets.bottom }}>
            <Image source={require("../assets/images/pomodoro.jpg")} style={styles.focuslogo} />

            <LinearGradient
                                colors={barColor.whiteColor as unknown as readonly [string, string, ...string[]]}
                                style={styles.headerCard}>
                                    <Entypo name="stopwatch" size={55} color="#353535" style={{marginTop: 30}}/>

                        <Text style={{fontSize: 30, fontWeight: 'bold'}}>Pomodoro Timer</Text>
                        {hasJoined || isFriendReady ? (
                            hasJoined ? (
                                <View style={{flexDirection: 'row', gap: 5}}>
                                    <MaterialIcons name="join-right" size={20} color="#006875" />
                                    <Text>You've joined the session with {hostName}</Text>
                                </View>
                            ) : (
                                <View style={{flexDirection: 'row', gap: 5}}>
                                    <MaterialIcons name="join-left" size={20} color="#006875" />
                                    <Text>{friendName} has joined the session</Text>
                                </View>
                            )
                        ) : (
                            <Text style={{fontSize: 17}}>Stay focused, stay productive</Text>
                        )}
                                    
                                    
                        
                                </LinearGradient>
               

            <View style={styles.container}>
            {status === 'setup' && (
                <View style={styles.contentContainer}>
                    <LinearGradient 
                                colors={['#aae6e991', '#93e5f38c', '#74ddf088',]}
                                style={{height: '15%', width: '100%', borderRadius: 20, justifyContent: 'center', alignItems: 'center', marginTop: 10}}>
                        
                        <View style={{ justifyContent: 'center', alignItems: 'center', flexDirection: 'row' }}>
                            <Text style={{fontSize: 70, fontWeight: '500'}}>{chosenLength}:00</Text>
                            <LottieView
                        source={require('../assets/animations/Loading sand clock.json')}
                        autoPlay
                        style={{width: 55, height: 55}}
                        />
                        </View>
                        
                        
                    </LinearGradient>
                     
                    <LinearGradient 
                        colors={['#aae6e9', '#93e5f3d0', '#74ddf0ea',]}
                        style={[styles.infoCard, {height: '40%'}]}>
    
                            <ScrollView showsVerticalScrollIndicator>
                                <View style={{flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10}}>
                                    <Ionicons name="information-circle" size={24} color="black" />
                                    <Text style={styles.cardTitle}>What is Pomodoro?</Text>
                                </View>
                                <Text style={{fontWeight: 'bold', fontSize: 20, marginBottom: 5}}>Make it simple:
                                    </Text>
                                <Text style={styles.cardBody}>
                                 The Pomodoro Technique is a productivity method that breaks your day into 25-minute focus sessions called
                                 "Pomodoros" separated by 5-minute breaks or 50-minute with 10-minute breaks. {'\n\n'}To succeed, you must deconstruct large, intimidating projects into small, specific
                                  steps that fit into a single session, or bundle several minor tasks together into one block to avoid wasting time.
                                   This cycle of intense focus followed by mandatory rest prevents mental fatigue, stops procrastination, and turns a
                                    mountain of work into a series of easily achievable goals.
                            </Text>
                            </ScrollView>
                    </LinearGradient>
                    <View style={styles.settingsRow}>
                                        <ThreeDButton 
                                            title="25 Minutes"
                                            onPress={() => setChosenLength(25)}
                                            style={{width: "100%", height: 55}} 
                                            borderRadius={15}
                                            subtitle='5 min break'
                                        >
                                            <Ionicons name="time" size={24} color="black" />
                                            </ThreeDButton>
                                        <ThreeDButton 
                                            title="50 Minutes"
                                            onPress={() => setChosenLength(50)}
                                            style={{width: "100%", height: 55, justifyContent:'center', alignItems: 'center'}} 
                                            borderRadius={15}
                                            subtitle='10 min break'
                                        >
                                            <Ionicons name="time" size={24} color="black" />
                                            </ThreeDButton>
                    </View>
                    <View>
                        <View style={{flexDirection: 'row',alignItems: 'center'}}>
                        <ThreeDButton title="Invite" onPress={() => setOpen(true)} borderRadius={15} style={{width: '95%', height:55}}>
                            <MaterialCommunityIcons name="account-multiple-plus" size={24} color="black" />
                        </ThreeDButton>
                    </View>
                    <View style={{flexDirection: 'row',alignItems: 'center'}}>
                        <ThreeDButton title="Start Timer" onPress={handleStartSession} borderRadius={15} style={{width: '95%', height:55}}>
                            <MaterialIcons name="timer" size={24} color="black" />
                        </ThreeDButton>
                    </View>
                    </View>
                    
                </View>
            )}

            {(status === 'session' || status === 'break') && (
                
                <View style={[styles.contentContainer, {gap: 10,}]}>
                    {status === 'break' ? (
                        <View style={{alignItems: 'center', justifyContent: 'center', width: '100%'}}>
                            <LinearGradient 
                                colors={['#aae6e991', '#93e5f38c', '#45cce488',]}
                                style={{height: '22%', width: '100%', flexDirection: 'column', borderRadius: 20, justifyContent: 'center', alignItems: 'center'}}>
                                    <View style={{flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#ffffff9c', borderRadius: 20, width: '50%', height: '20%', justifyContent: 'center'}}>
                                        <MaterialCommunityIcons name="coffee" size={24} color="black" />
                                        <Text style={{fontWeight: '700', fontSize: 16}}>Break Time {isPaused && '(Paused)'}</Text>
                                    </View>
                            <Text style={{fontSize: 70, fontWeight: '500'}}>{formattedMinutes}:{formattedSeconds}</Text>
                           
                            </LinearGradient>
                            {status === 'break' && points === 0 ? (
                                <LottieView
                        source={require('../assets/animations/Tree.json')}
                            key={status}
                            progress={progress}
                            autoPlay={false} 
                            loop={false}
                            style={{ width: 400, height: 450 }}
                            />
                            ) :
                            (
                                <LottieView
                        source={require('../assets/animations/break chair.json')}
                            autoPlay
                            loop
                            style={{ width: 410, height: 450 }}
                            />
                            )}
                            <Pressable onPress={onTap} onPressIn={onPressIn} onPressOut={onPressOut}>
                            <View style={{flexDirection: 'row', gap: 7, alignItems: 'center', backgroundColor: '#45cce488', padding: 15, borderRadius: 15, overflow: 'hidden', position: 'relative'}}>
                                <Animated.View style={{position: 'absolute', left: 0, top: 0, bottom: 0, width: holdFillWidth, backgroundColor: '#1897adcc', borderRadius: 15}} />
                            
                            <View style={{flexDirection: 'row', gap: 7, alignItems: 'center', zIndex: 1}}>
                                <MaterialIcons name="check-circle" size={24} color="black" />
                                <Text>Session {chosenLength} min  |</Text>
                            </View>
                            <View style={{flexDirection: 'row', gap: 7, alignItems: 'center', zIndex: 1}}>
                                {chosenLength === 25? (
                                    <View style={{flexDirection: 'row', gap: 7, alignItems: 'center'}}>
                                        <MaterialCommunityIcons name="coffee" size={24} color="black" />
                                    <Text>Break 5 min</Text>
                                    </View>
                                ) : 
                                (
                                    <View style={{flexDirection: 'row', gap: 7, alignItems: 'center'}}>
                                        <MaterialCommunityIcons name="coffee" size={24} color="black" />
                                    <Text>Break 10 min</Text>
                                    </View>
                                )}
                            </View>
                            {isHolding && <Text style={{fontSize: 10, color: '#8b0000', fontWeight: 'bold', zIndex: 1}}>Hold to end session...</Text>}
                        </View>
                        </Pressable>
                            </View>
                    ) : (
                        <View style={{alignItems: 'center', justifyContent: 'center', width: '100%'}}>
                            <LinearGradient 
                                colors={['#aae6e991', '#93e5f38c', '#45cce488',]}
                                style={{height: '22%', width: '100%', flexDirection: 'column', borderRadius: 20, justifyContent: 'center', alignItems: 'center'}}>
                                    <View style={{flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#ffffff9c', borderRadius: 20, width: '85%', height: '20%', justifyContent: 'center'}}>
                                        <MaterialCommunityIcons name="clock-check" size={20} color="black" />
                                        <Text style={{fontWeight: '700', fontSize: 16}}>Session Until 30 Min Break: {chosenLength === 25 ? (
                                            <Text>{points}/4</Text>) :
                                            (
                                                <Text>{points/2}/2</Text>
                                            )}
                                            {isPaused && ' (Paused)'}</Text>
                                    </View>
                                
                        <Text style={{fontSize: 70, fontWeight: '500'}}>{formattedMinutes}:{formattedSeconds}</Text>
                        
                    </LinearGradient>
                            {currentAnimation && (
                            <LottieView
                        source={currentAnimation}
                        autoPlay
                        style={{ width: "100%", height: 450, maxWidth: 400, maxHeight: 450 }}
                        resizeMode="contain"
                        />
                            )}
                        <Pressable onPress={onTap} onPressIn={onPressIn} onPressOut={onPressOut}>
                        <View style={{flexDirection: 'row', gap: 7, alignItems: 'center', backgroundColor: '#45cce488', padding: 15, borderRadius: 15, overflow: 'hidden', position: 'relative'}}>
                            <Animated.View style={{position: 'absolute', left: 0, top: 0, bottom: 0, width: holdFillWidth, backgroundColor: '#1897adcc', borderRadius: 15}} />
                            
                            <View style={{flexDirection: 'row', gap: 7, alignItems: 'center', zIndex: 1}}>
                                <FontAwesome name={isPaused? "play-circle" : "pause-circle" }size={24} color="black" />
                                <Text>Session {chosenLength} min  |</Text>
                            </View>
                            <View style={{flexDirection: 'row', gap: 7, alignItems: 'center', zIndex: 1}}>
                                {chosenLength === 25? (
                                    <View style={{flexDirection: 'row', gap: 7, alignItems: 'center'}}>
                                        <MaterialCommunityIcons name="coffee" size={24} color="black" />
                                    <Text>Break 5 min</Text>
                                    </View>
                                ) : 
                                (
                                    <View style={{flexDirection: 'row', gap: 7, alignItems: 'center'}}>
                                        <MaterialCommunityIcons name="coffee" size={24} color="black" />
                                    <Text>Break 10 min</Text>
                                    </View>
                                )}
                            </View>
                            {isHolding && <Text style={{fontSize: 10, color: '#8b0000', fontWeight: 'bold', zIndex: 1}}>Hold to end session...</Text>}
                        </View>
                        </Pressable>
                        </View>
                        
                    )}
                    
                </View>
            )}
            </View>
            <Modal 
            animationType='none'
            transparent={true}
            visible={open}
            onRequestClose={() => {
                setOpen(!open)
            }}>
                <View style={styles.centeredView}>
            <View style={styles.modalView}>
                <Text style={{fontSize: 25, fontWeight: 'bold'}}>Invite a Friend</Text>
                <View style={{width: '90%', backgroundColor: '#fff', borderRadius: 5, paddingHorizontal: 15, shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 4}}>
                    <TextInput
                    value={receiver}
                    onChangeText={setReceiver}
                    placeholder='Enter Email of the Invitee'
                    placeholderTextColor={'black'}
                    />
                </View>
                {error? <Text>{error}</Text> : null}
              
              <View style={{flexDirection: 'row', gap: 20}}>
                <ThreeDButton title='Cancel' onPress={() => setOpen(false)} borderRadius={10}
              style={{width: 100, height: 35}}/>
                    <ThreeDButton title='Invite' onPress={handleInvite} borderRadius={10}
              style={{width: 100, height: 35}}>
                <MaterialCommunityIcons name="account-multiple-plus" size={24} color="black" />
              </ThreeDButton>
              </View>
              

            </View>
          </View>
        </Modal>

       <Modal
  animationType="fade" // 'fade' usually looks smoother for popups
  transparent={true}
  visible={!!invitationData} // Converts object to boolean (true if data exists)
  onRequestClose={() => {
    // Required for Android back button
    setInvitationData(null);
  }}
>
  <View style={styles.centeredView}>
    <View style={styles.modalView}>
      <Text style={[styles.modalText, {fontSize: 22, fontWeight: 'bold'}]}>
        Start a session with {hostName}?
      </Text>
      
      <View style={styles.buttonContainer}>
        <ThreeDButton 
          title="Deny" 
          borderRadius={15}
          onPress={denyInvitation} 
          style={{ width: 120, height: 35 }}
        />
        <ThreeDButton 
          title="Accept" 
          borderRadius={15} 
          onPress={acceptInvitation}
          style={{ width: 120, height: 35 }}
        />
      </View>
    </View>
  </View>
</Modal>
        </View>
    )
};

const styles = StyleSheet.create({
    container:{
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        width: '95%'
    },

    focuslogo: {
    position: 'absolute',
    width: "100%",
    height: "100%",
    opacity: .02,
    },

    headerCard: {
      width: '100%',
      height: '22%',
      borderWidth: .2,
      padding: 10,
      justifyContent: 'flex-start',
      borderBottomLeftRadius: 30,
      borderBottomRightRadius: 30,
      borderTopLeftRadius: 0,
      borderTopRightRadius: 0,
      alignItems: 'center',
      gap: 7
    },
    contentContainer: {
        flex: 1,
        justifyContent: 'flex-start',
        alignItems: 'center',
        width: '100%',
        gap: 10
    },
    infoCard: {
        width: '100%',
        height: '25%', 
        borderRadius: 25,
        padding: 20,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 5 },
        shadowOpacity: 0.3,
        shadowRadius: 6,
        elevation: 8,
    },
    cardTitle: {
        fontSize: 24,
        textDecorationLine: 'underline',
        fontWeight: 'bold'
    },
    cardBody: {
        fontSize: 16,
        color: 'rgb(8, 8, 8)',
        lineHeight: 25,
    },
    settingsRow: {
        flexDirection: 'row',
        justifyContent: 'center',
        width: '45%',
        alignItems: 'center',
        gap: 30
    },
    centeredView: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: 'rgba(0,0,0,0.5)'
    },
    modalView: {
        margin: 20,
        backgroundColor: "#e4fcfc",
        borderRadius: 15,
        padding: 35,
        gap: 15,
        alignItems: "center",
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 4,
        elevation: 5,
        width: '90%'
    },
    input: {
        height: 50,
        margin: 12,
        borderWidth: 1,
        padding: 10,
        width: '100%',
        borderRadius: 15,
        borderColor: '#ccc',
        backgroundColor: '#f9f9f9'
    },
  textStyle: {
    color: 'white',
    fontWeight: 'bold',
    textAlign: 'center',
  },
  modalText: {
    marginBottom: 15,
    textAlign: 'center',
  },
  textinput:{
    width: '100%',
    paddingHorizontal: 15,
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: 20,
    justifyContent: 'center',
    alignItems: 'center',
  }
});