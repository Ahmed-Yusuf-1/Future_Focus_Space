import React, {useState, useEffect, useEffectEvent} from 'react';
import {Text, View, StyleSheet, TextInput, ScrollView, Animated, ActivityIndicator, KeyboardAvoidingView, Platform, TouchableWithoutFeedback, Keyboard} from 'react-native';
import { OrganicCard, organicTheme } from '@/components/OrganicCard';
import Ionicons from '@expo/vector-icons/Ionicons';
import { PieChart } from "react-native-gifted-charts";
import { useAudioRecorder, RecordingPresets, requestRecordingPermissionsAsync, setAudioModeAsync } from 'expo-audio';
import type { AudioRecorder } from 'expo-audio';
import SimpleLineIcons from '@expo/vector-icons/SimpleLineIcons';
import { readAsStringAsync } from 'expo-file-system/legacy';
import { deleteRecordings } from '@/components/recordings';
import { createQuiz, gradeExplanation } from '@/components/server/calls';
import { explainServerProblem } from '@/components/server/serverProblem';
import { loadWeaknesses, saveWeaknesses, topicKey } from '@/components/studyHistory';

import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from 'expo-router';
import Octicons from '@expo/vector-icons/Octicons';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import FontAwesome6 from '@expo/vector-icons/FontAwesome6';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useFonts, PlayfairDisplay_400Regular, PlayfairDisplay_400Regular_Italic } from '@expo-google-fonts/playfair-display';
import { Lato_400Regular } from '@expo-google-fonts/lato';
import { useTheme } from '../components/ThemeContext';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STUDY_MATERIALS_CACHE_KEY = 'activeRecallStudyMaterialsCacheV1';
const RECORD_FOR_SECONDS = 59;

type StudyMaterialCacheEntry = {
    summary: string;
    quiz: string[];
    updatedAt: number;
};

// Safe AsyncStorage JSON reader that returns null on missing/invalid payloads.
const readJsonFromStorage = async <T,>(key: string): Promise<T | null> => {
    try {
        const raw = await AsyncStorage.getItem(key);
        if (!raw) return null;
        return JSON.parse(raw) as T;
    } catch {
        return null;
    }
};

// Safe AsyncStorage JSON writer. Failures are intentionally swallowed to avoid UX interruption.
const writeJsonToStorage = async <T,>(key: string, value: T) => {
    try {
        await AsyncStorage.setItem(key, JSON.stringify(value));
    } catch {
    }
};

/**
 * Active Recall workflow screen.
 *
 * Flow:
 * 1) User enters a topic and quiz settings.
 * 2) Cloud Function generates a summary and short-answer questions.
 * 3) User answers questions and records an explanation.
 * 4) Cloud Function grades quiz + audio explanation.
 * 5) Results/weaknesses are persisted for future personalization.
 */
export default function ActiveRecall(){
    const insets = useSafeAreaInsets();
    const { isDark, colors } = useTheme();
    const navigation = useNavigation();
    const audioRecorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
    // Quiz configuration options exposed in setup UI.
    const questionOptions = ["10", "15", "20", "25", "30"];
    const difficultyOptions = ["Easy", "Medium", "Hard", "Expert"]

    // Audio capture state used for explanation grading.
    const [recording, setRecording] = useState<AudioRecorder | null>(null);

    // Core quiz/session state.
    const [prompt, setPrompt] = useState('');
    const [loading, setLoading] = useState(false);
    const [pressed, setPressed] = useState(false)
    const [step, setStep] = useState(0);
    const [error, setError] = useState('');
    const [answer, setAnswer] = useState('');
    const [answerlist, setAnswerList] = useState<string[]>([])
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0)
    const [questions, setQuestions] = useState<string[]>([]);
    const [secondsLeft, setSecondsLeft] = useState(RECORD_FOR_SECONDS);
    const [summaryText, setSummaryText] = useState('');
    const [difficulty, setDifficulty] = useState("Medium");
    const [numberofquestions, setNumberofQuestions] = useState("10")
    const [weaknessesToUseForExplaining, setWeaknessesToUseForExplaining] = useState<string[]>([]);
    const [finalScores, setFinalScores] = useState({
        quizscore: 0,
        clarity: 0,
        keywords: 0,
        detail: 0,
        weaknesses: [] as string[],
        toImprove: ""
    });
    // Kept until it has been graded, so that a lost connection does not cost it.
    const [audioBase64String, setAudioBase64String] = useState('');
    const [isFromLastTime, setIsFromLastTime] = useState(false);

    // Stores generated summary + quiz per normalized topic for offline reuse.
    const saveStudyMaterialToCache = async (topic: string, summary: string, quiz: string[]) => {
        const normalizedTopic = topicKey(topic);
        if (!normalizedTopic || !summary || !Array.isArray(quiz) || quiz.length === 0) return;

        const cache =
            (await readJsonFromStorage<Record<string, StudyMaterialCacheEntry>>(STUDY_MATERIALS_CACHE_KEY)) || {};

        cache[normalizedTopic] = {
            summary,
            quiz,
            updatedAt: Date.now(),
        };

        await writeJsonToStorage(STUDY_MATERIALS_CACHE_KEY, cache);
    };

    // What was made for this topic last time, for when the server cannot help.
    const getCachedStudyMaterial = async (topic: string) => {
        const cache =
            (await readJsonFromStorage<Record<string, StudyMaterialCacheEntry>>(STUDY_MATERIALS_CACHE_KEY)) || {};
        const lastTime = cache[topicKey(topic)];
        // Every object has a "constructor", which is also a topic to learn.
        return Array.isArray(lastTime?.quiz) ? lastTime : null;
    };

const [isKeyboardVisible, setKeyboardVisible] = useState(false);

const [fontsLoaded] = useFonts({
    PlayfairDisplay_400Regular,
    PlayfairDisplay_400Regular_Italic,
    Lato_400Regular,
});

useEffect(() => {
    const keyboardDidShowListener = Keyboard.addListener(
        'keyboardDidShow',
        () => { setKeyboardVisible(true); }
    );
    const keyboardDidHideListener = Keyboard.addListener(
        'keyboardDidHide',
        () => { setKeyboardVisible(false); }
    );

    return () => {
        keyboardDidHideListener.remove();
        keyboardDidShowListener.remove();
    };
}, []);

   

// Chart slices and overall score are derived from the current grading result.
const pieData = [
    { value: finalScores.quizscore * 10, color: organicTheme.green, text: 'Quiz Score' },
    { value: finalScores.clarity * 10, color: organicTheme.blue, text: 'Clarity' },
    { value: finalScores.keywords * 10, color: organicTheme.beige, text: 'Keywords' },
    { value: finalScores.detail * 10, color: '#C8B6A6', text: 'Detail' },
];
const overallScore = ((finalScores.clarity + finalScores.detail + finalScores.keywords + finalScores.quizscore) * 10) / 4;


    const [dot1] = useState(() => new Animated.Value(0));
    const [dot2] = useState(() => new Animated.Value(0));
    const [dot3] = useState(() => new Animated.Value(0));

    // Returns whether the microphone is on.
    const startRecording = async (): Promise<boolean> => {
        try {
            const { granted } = await requestRecordingPermissionsAsync();
            if (!granted) {
                setError('Focus Space needs the microphone for this. You can allow it in the settings of your phone.');
                return false;
            }
            await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
            await audioRecorder.prepareToRecordAsync();
            audioRecorder.record();
            setRecording(audioRecorder);
            return true;
        } catch (err) {
            console.warn('Recording did not start', err);
            setError('The recording did not start. Please try again.');
            return false;
        }
    };

    const stopRecording = async (): Promise<string> => {
        if (!recording) return '';
        try {
            await recording.stop();
            const { uri } = recording;
            setRecording(null);
            if (!uri) return '';
            const audio = await readAsStringAsync(uri, { encoding: 'base64' });
            await deleteRecordings();
            setAudioBase64String(audio);
            return audio;
        } catch (err) {
            console.warn('Recording did not stop', err);
            return '';
        }
    };

    const generateContent = async () => {
        const topic = prompt.trim();
        setError('');
        setLoading(true);
        try {
            const weaknesses = await loadWeaknesses(topic);
            setWeaknessesToUseForExplaining(weaknesses);
            const made = await createQuiz({
                topic,
                questions: Number(numberofquestions),
                difficulty,
                weaknesses,
            });
            setIsFromLastTime(false);
            setSummaryText(made.summary);
            setQuestions(made.quiz);
            setStep(1);
            await saveStudyMaterialToCache(topic, made.summary, made.quiz);
        } catch (err) {
            const lastTime = await getCachedStudyMaterial(topic);
            if (lastTime) {
                setIsFromLastTime(true);
                setSummaryText(lastTime.summary);
                setQuestions(lastTime.quiz);
                setStep(1);
            } else {
                setError(explainServerProblem(err, 'We could not make a quiz. Please try again.'));
            }
        } finally {
            setLoading(false);
        }
    };

    const evaluateScore = async (audio: string) => {
        setError('');
        setLoading(true);
        try {
            const scores = await gradeExplanation({
                topic: prompt.trim(),
                quiz: questions.map((question, index) => ({
                    question,
                    answer: answerlist[index] ?? '',
                })),
                weaknesses: weaknessesToUseForExplaining,
                audio,
            });
            // Not waited for: without a connection it only finishes later.
            void saveWeaknesses(prompt, scores.weaknesses);
            setFinalScores(scores);
            setAudioBase64String('');
            setStep(5);
        } catch (err) {
            setError(explainServerProblem(err, 'We could not grade this. Please try again.'));
        } finally {
            setLoading(false);
        }
    };

    const stopRecordingstep = async () => {
        if (pressed) return;
        setPressed(true);
        setSecondsLeft(0);
        const audio = await stopRecording();
        if (audio) await evaluateScore(audio);
        else setError('The recording did not work. Please record it again.');
    };
    const onTimeUp = useEffectEvent(() => void stopRecordingstep());

    // The microphone goes off together with the countdown.
    useEffect(() => {
        if (step !== 4 || !recording || pressed) return;
        const tick = setTimeout(() => {
            if (secondsLeft > 1) setSecondsLeft(secondsLeft - 1);
            else onTimeUp();
        }, 1000);
        return () => clearTimeout(tick);
    }, [step, recording, pressed, secondsLeft]);

    // Leaving the page turns the microphone off and throws the recording away.
    const onLeave = useEffectEvent(async () => {
        if (!recording || pressed) return;
        await recording.stop().catch(() => {});
        await deleteRecordings();
        setRecording(null);
        setStep(3);
    });
    useEffect(() => navigation.addListener('blur', () => void onLeave()), [navigation]);
    useEffect(() => {
        // Also what is left after the app was closed in the middle of one.
        void deleteRecordings();
        return () => void deleteRecordings();
    }, []);

    useEffect(() => {
  // 1. Create a variable to hold the animation instance
  let activeAnimation: Animated.CompositeAnimation;

  if (step === 4) {
    const createBouncyAnimation = (value: Animated.Value) => {
      return Animated.sequence([
        Animated.timing(value, {
          toValue: -15,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.timing(value, {
          toValue: 0,
          duration: 400,
          useNativeDriver: true,
        }),
      ]);
    };

    // 2. Assign the loop to your variable
    activeAnimation = Animated.loop(
      Animated.stagger(150, [
        createBouncyAnimation(dot1),
        createBouncyAnimation(dot2),
        createBouncyAnimation(dot3),
      ])
    );

    // 3. Start it
    activeAnimation.start();
  }

  // 4. The Cleanup: This stops the dots from bouncing if the user leaves step 4
  return () => {
    if (activeAnimation) {
      activeAnimation.stop();
    }
  };
}, [step, dot1, dot2, dot3]);

    const handleGenerate = () => {
        if (prompt.trim()) void generateContent();
        else setError('Enter a topic first.');
    };
    const handlerestart = () =>{
        setPrompt('')
        setStep(0)
        setError('')
        setSecondsLeft(RECORD_FOR_SECONDS)
        setAudioBase64String('')
        setCurrentQuestionIndex(0)
        setAnswerList([])
        setSummaryText('')
        setDifficulty("Medium")
        setNumberofQuestions("10")
        setPressed(false)

    };

    const handlenext= () =>{
        setStep(step + 1)
    };
    // Also for recording again, after something went wrong.
    const startrecordingstep = async () => {
        setError('');
        setPressed(false);
        setSecondsLeft(RECORD_FOR_SECONDS);
        setStep((await startRecording()) ? 4 : 3);
    };

    const cyclethroughquiz = () => {
        const currentIndex = questionOptions.indexOf(numberofquestions);
        let nextIndex = 0;

        if(currentIndex < questionOptions.length - 1){
           nextIndex =  currentIndex + 1;
           
        } else {
            nextIndex = 0;
        }
        setNumberofQuestions(questionOptions[nextIndex])
    };

    const cyclethroughdifficulty = () =>{
        const currentIndex = difficultyOptions.indexOf(difficulty);
        let nextIndex = 0;

        if(currentIndex < difficultyOptions.length - 1){
            nextIndex = currentIndex + 1;
        } else {
            nextIndex = 0;
        }
        setDifficulty(difficultyOptions[nextIndex])
    }

    const handlequestion = () => {
        if(answer != null && answer.length > 0){
        setAnswerList(prev => [...prev, answer.trim()]);

        setAnswer('')
        setError('')
        if(currentQuestionIndex < questions.length - 1){
            setCurrentQuestionIndex(currentQuestionIndex + 1 )
            
        } else {
            setStep(3)
        }
    }
        else {
            setError("Please Enter Answer")
        }
    }
    const renderDot = (color: string) => {
    return (
        <View
            style={{
                height: 10,
                width: 10,
                borderRadius: 5,
                backgroundColor: color,
                marginRight: 8,
            }}
        />
    );
};

const renderLegendComponent = () => {
    return (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', marginTop: 15, gap: 10 }}>
            {pieData.map((item, index) => (
                <View key={index} style={{ flexDirection: 'row', alignItems: 'center'}}>
                    {renderDot(item.color)}
                    <Text style={{ color: colors.text, fontFamily: 'Lato_400Regular', fontSize: 13 }}>
                        {item.text}: {item.value}%
                    </Text>
                </View>
            ))}
        </View>
    );
};

    if (!fontsLoaded) {
        return null;
    }
    
    return(
        <LinearGradient
            colors={[colors.gradientStart, colors.gradientEnd]}
            style={{ flex: 1, paddingBottom: insets.bottom }}
        >
            {/* Header */}
            {!isKeyboardVisible && (
                <View style={styles.headerSection}>
                    <View style={[styles.tagContainer, { borderColor: colors.tagBorder }]}>
                        <Text style={[styles.tagText, { color: colors.text }]}>Study Method</Text>
                    </View>
                    <Text style={[styles.heroTitle, { color: colors.text }]}>
                        Active
                        <Text style={styles.heroTitleItalic}> recall.</Text>
                    </Text>
                    <Text style={[styles.heroSubtitle, { color: colors.text }]}>
                        Test yourself, remember better.
                    </Text>
                </View>
            )}

        <KeyboardAvoidingView 
            behavior={Platform.OS === 'ios' ? 'padding' : 'padding'}
            style={{flex: 1}}
            keyboardVerticalOffset={Platform.OS === 'ios' ? 50 : 20}
        >

    <View style={styles.container}>
        
        
        {step === 0 && (
            <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
            <View style={styles.contentContainer}>
                <View style={[styles.infoCard, { flex: 0, height: '60%', backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
                    <ScrollView showsVerticalScrollIndicator={false}>
                        <View style={{flexDirection: 'row',  alignItems: 'center', marginBottom: 12}}>
                            <View style={[styles.iconBadge, { backgroundColor: colors.iconBadge }]}>
                                <Ionicons name="information-circle" size={20} color={colors.text} />
                            </View>
                            <Text style={[styles.cardTitle, { color: colors.text }]}>What is Active Recall</Text>
                        </View>
                        <Text style={[styles.cardBody, { color: colors.text }]}>
                            Active recall is a powerful study technique that involves deliberately retrieving information from a memory rather than passively re-reading or reviewing notes.
                            {'\n\n'}
                            It actively strengthens neural pathways, making information easier to recall in the future.
                        </Text>
                    </ScrollView>
                </View>

                <View style={styles.settingsRow}>
                    <OrganicCard
                        title={"Questions: " + numberofquestions}
                        onPress={cyclethroughquiz}
                        color={colors.green}
                        height={50}
                        width="48%"
                        borderRadius={16}
                        fontSize={14}
                        showArrow={false}
                        icon={<MaterialIcons name="quiz" size={18} color={colors.text} />}
                    />
                    <OrganicCard
                        title={"Diff: " + difficulty}
                        onPress={cyclethroughdifficulty}
                        color={colors.beige}
                        height={50}
                        width="48%"
                        borderRadius={16}
                        fontSize={14}
                        showArrow={false}
                        icon={difficulty === "Easy" ? (
                            <MaterialCommunityIcons name="speedometer-slow" size={18} color={colors.text} />
                        ) : difficulty === "Medium" ? (
                            <MaterialCommunityIcons name="speedometer-medium" size={18} color={colors.text} />
                        ) : difficulty === "Hard" ? (
                            <MaterialCommunityIcons name="speedometer" size={18} color={colors.text} />
                        ) : (
                            <MaterialCommunityIcons name="brain" size={18} color={colors.text} />
                        )}
                    />
                </View>

                <View style={styles.inputSection}>
                    {error ? (
                        <View style={styles.errorContainer}>
                            <Text style={styles.errorText}>{error}</Text>
                        </View>
                    ) : null}
                    <View style={[styles.inputContainer, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder }]}>
                        <Octicons name="pencil" size={16} color={colors.text} style={{opacity: 0.5, marginRight: 12}} />
                        <TextInput
                            style={[styles.input, { color: colors.text }]}
                            placeholder='Enter topic (e.g. Photosynthesis)'
                            placeholderTextColor={colors.placeholder}
                            value={prompt}
                            onChangeText={setPrompt}
                            editable={!loading}
                            maxLength={200}
                        />
                    </View>
                    <Text style={[styles.smallPrint, { color: colors.text }]}>
                        Google&apos;s AI (Gemini) gets your topic and writes the quiz.
                    </Text>

                    {loading ? (
                        <ActivityIndicator size='large' color={colors.text}/>
                    ) : (
                        <View style={{width: '90%'}}>
                            <OrganicCard
                                title="Generate Topic"
                                onPress={handleGenerate}
                                color={isDark ? '#4A5568' : organicTheme.charcoal}
                                textColor={isDark ? colors.text : organicTheme.bone}
                                height={50}
                                borderRadius={20}
                                fontSize={17}
                                showArrow={false}
                                icon={<Ionicons name="sparkles" size={18} color={isDark ? colors.text : organicTheme.bone} />}
                            />
                        </View>
                    )}
                </View>

            </View>
            </TouchableWithoutFeedback>
        )}
        




        {step === 1 && (
            <View style={styles.contentContainer}>
                <Text style={[styles.pageTitle, { color: colors.text }]}>Topic Summary</Text>
                {isFromLastTime ? (
                    <Text style={[styles.smallPrint, { color: colors.text }]}>
                        This is from last time, because we could not make a new one.
                    </Text>
                ) : null}
                <View style={[styles.infoCard, { flex: 0, height: '65%', backgroundColor: colors.card, borderColor: colors.cardBorder}]}>
                    <ScrollView contentContainerStyle={{paddingBottom: 20}} showsVerticalScrollIndicator={false}>
                        <View style={{flexDirection: 'row', gap: 10, marginBottom: 12, alignItems: 'center'}}>
                            <View style={[styles.iconBadge, { backgroundColor: colors.iconBadge }]}>
                                <MaterialCommunityIcons name="file-document" size={18} color={colors.text} />
                            </View>
                            <Text style={[styles.cardTitle, { color: colors.text }]}>Study This Topic Summary</Text>
                        </View>
                        <Text style={[styles.cardBody, {fontSize: 17, lineHeight: 26, color: colors.text}]}>
                            {summaryText}
                        </Text>
                    </ScrollView>
                </View>
                <View style={styles.settingsRow}>
                    <OrganicCard
                        title="Restart"
                        onPress={handlerestart}
                        color={colors.beige}
                        height={50}
                        width="48%"
                        borderRadius={16}
                        fontSize={15}
                        showArrow={false}
                        icon={<FontAwesome name="repeat" size={16} color={colors.text} />}
                    />
                    <OrganicCard
                        title="Take Quiz"
                        onPress={handlenext}
                        color={colors.green}
                        height={50}
                        width="48%"
                        borderRadius={16}
                        fontSize={15}
                        showArrow={false}
                        icon={<MaterialIcons name="quiz" size={18} color={colors.text} />}
                    />
                </View>

            </View>

            
        )}

        {step === 2 && (
    <View style={{ flex: 1, width: '100%', alignItems: 'center' }}>
        <View style={{ flex: 1, alignItems: 'center', width: '100%', justifyContent: 'flex-start', gap: 18, marginTop: 20 }}>
            <View style={{ width: '85%', alignItems: 'center', gap: 10 }}>
                <View style={[styles.progressContainer, { backgroundColor: colors.progressBg }]}>
                    <View style={[styles.progressBar, { width: `${((currentQuestionIndex + 1) / questions.length) * 100}%` }]} />
                </View>
                <Text style={[styles.progressText, { color: colors.text }]}>
                    Question {currentQuestionIndex + 1} of {questions.length}
                </Text>
            </View>

            <View style={[styles.infoCard, { flex: 0, minHeight: 180, justifyContent: 'center', backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
                <Text style={{ fontSize: 16, fontFamily: 'Lato_400Regular', color: colors.text, lineHeight: 24 }}>
                    {questions[currentQuestionIndex]}
                </Text> 
            </View>
            {error ? (
                <View style={[styles.errorContainer, {width: '90%'}]}>
                    <Text style={styles.errorText}>{error}</Text>
                </View>
            ) : null}

            <View style={[styles.inputContainer, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder }]}>
                <SimpleLineIcons name="pencil" size={14} color={colors.text} style={{opacity: 0.5, marginRight: 12}} />
                <TextInput 
                    value={answer} 
                    onChangeText={setAnswer} 
                    style={[styles.input, { color: colors.text }]} 
                    placeholder='Type your answer here...' 
                    placeholderTextColor={colors.placeholder}
                />
            </View>
        </View>
        <View style={{width: "90%", marginBottom: 10}}>
            <OrganicCard
                title="Submit Answer"
                onPress={handlequestion}
                color={isDark ? '#4A5568' : organicTheme.charcoal}
                textColor={isDark ? colors.text : organicTheme.bone}
                height={50}
                borderRadius={20}
                fontSize={17}
                showArrow={false}
                icon={<Ionicons name="checkmark-circle-outline" size={20} color={isDark ? colors.text : organicTheme.bone} />}
            />
        </View>
    </View>
)}



{step === 3 && (
        <View style={[styles.contentContainer, {justifyContent: 'flex-start'}]}>
            <Text style={[styles.pageTitle, { color: colors.text }]}>Explanation Exam</Text>
            <View style={[styles.infoCard, {flex: 0, height: '55%', backgroundColor: colors.card, borderColor: colors.cardBorder}]}>
                <ScrollView showsVerticalScrollIndicator={false}>
                    <View style={{gap: 15}}>
                        <View style={{flexDirection: 'row', gap: 10, alignItems: 'center'}}>
                            <View style={[styles.iconBadge, { backgroundColor: colors.iconBadge }]}>
                                <MaterialCommunityIcons name="account-voice" size={20} color={colors.text} />
                            </View>
                            <Text style={[styles.cardTitle, { color: colors.text }]}>Speak Your Mind</Text>
                        </View>
                        <Text style={[styles.cardBody, { color: colors.text }]}>
                            Explain <Text style={{textDecorationLine: 'underline', fontFamily: 'PlayfairDisplay_400Regular_Italic'}}>{prompt}</Text> out loud in your own words.
                        </Text>
                        
                        {weaknessesToUseForExplaining.length > 0 && (
                            <View style={[styles.focusCard, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.5)' }]}>
                                <FontAwesome6 name="circle-exclamation" size={18} color={colors.text} />
                                <Text style={[styles.cardBody, {fontSize: 15, flex: 1, color: colors.text}]}>
                                    Focus specifically on: {'\n\n'}{weaknessesToUseForExplaining.join(' & ')}
                                </Text>
                            </View>
                        )}
                        <View style={[styles.focusCard, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.5)' }]}>
                            <Ionicons name="information-circle-outline" size={20} color={colors.text} />
                            <Text style={[styles.cardBody, {fontSize: 14, fontStyle: 'italic', flex: 1, opacity: 0.7, color: colors.text}]}>
                                You have a minute. Google&apos;s AI (Gemini) gets your recording and your answers to grade them. Focus Space does not keep the recording.
                            </Text>
                        </View>
                    </View>
                </ScrollView>
            </View>
            {error ? (
                <View style={[styles.errorContainer, {width: '90%'}]}>
                    <Text style={styles.errorText}>{error}</Text>
                </View>
            ) : null}
            <View style={{width: '90%'}}>
                <OrganicCard
                    title="Start Recording"
                    onPress={startrecordingstep}
                    color={isDark ? '#4A5568' : organicTheme.charcoal}
                    textColor={isDark ? colors.text : organicTheme.bone}
                    height={50}
                    borderRadius={20}
                    fontSize={17}
                    showArrow={false}
                    icon={<FontAwesome name="microphone" size={18} color="#E74C3C" />}
                />
            </View>
        </View>
    )}

    {step === 4 && (
        <View style={[styles.contentContainer, {justifyContent: 'flex-start'}]}>
            <View style={[styles.infoCard, {flex: 0, height: '50%', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card, borderColor: colors.cardBorder}]}>
                <View style={styles.timerContainer}>
                    <View style={{backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.5)', borderRadius: 50, padding: 20}}>
                        <FontAwesome name="microphone" size={45} color="#E74C3C" />
                    </View>
                    <Text style={[styles.timerLabel, { color: colors.text }]}>{recording ? 'Recording...' : 'Recorded'}</Text>
                    {recording ? (
                        <>
                            <Text style={[styles.timerText, { color: colors.text }]}>{secondsLeft}</Text>
                            <Text style={{fontSize: 16, fontFamily: 'Lato_400Regular', color: colors.text, opacity: 0.6}}>Seconds left</Text>
                        </>
                    ) : null}
                </View>
            </View>
            

            <View style={{ marginTop: 30, width: '90%', alignItems: 'center' }}>
                {error ? (
                    <View style={styles.errorContainer}>
                        <Text style={styles.errorText}>{error}</Text>
                    </View>
                ) : pressed ? (
                    <View style={{alignItems: 'center', gap: 10}}>
                        <ActivityIndicator size="large" color={colors.text} />
                        <Text style={[styles.progressText, {fontSize: 18, fontFamily: 'PlayfairDisplay_400Regular_Italic', color: colors.text}]}>Evaluating Your Score</Text>
                    </View>
                ) : (
                    <View style={{ flexDirection: 'row', gap: 15 }}>
                        <Animated.Text style={[styles.pulsingDot, { color: colors.charcoal, transform: [{ translateY: dot1 }] }]}>•</Animated.Text>
                        <Animated.Text style={[styles.pulsingDot, { color: colors.charcoal, transform: [{ translateY: dot2 }] }]}>•</Animated.Text>
                        <Animated.Text style={[styles.pulsingDot, { color: colors.charcoal, transform: [{ translateY: dot3 }] }]}>•</Animated.Text>
                    </View>
                )}
            </View>

            {pressed && !error ? null : (
                <View style={{width: '90%', marginTop: 20}}>
                    <OrganicCard
                        title={!error ? 'Stop & Evaluate' : audioBase64String ? 'Try Again' : 'Record Again'}
                        onPress={!error
                            ? stopRecordingstep
                            : audioBase64String
                                ? () => evaluateScore(audioBase64String)
                                : startrecordingstep}
                        color={isDark ? '#4A5568' : organicTheme.charcoal}
                        textColor={isDark ? colors.text : organicTheme.bone}
                        height={50}
                        borderRadius={20}
                        fontSize={17}
                        showArrow={false}
                        icon={error ? undefined : <Ionicons name="stop-circle-outline" size={20} color="#E74C3C" />}
                    />
                </View>
            )}

        </View>
        
  
)}

    {step === 5 && (
    <ScrollView contentContainerStyle={{alignItems:'center', paddingBottom: 30, gap: 16, paddingTop: 10}} showsVerticalScrollIndicator={false}>

        <Text style={[styles.pageTitle, { color: colors.text }]}>Your Results</Text>
        

        <View style={[styles.infoCard, { flex: 0, alignItems: 'center', paddingVertical: 20, backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
            <PieChart
                data={pieData}
                donut
                showGradient
                sectionAutoFocus
                radius={100}
                innerRadius={65}
                innerCircleColor={isDark ? colors.gradientEnd : organicTheme.bone}
                innerCircleBorderColor={colors.text}
                innerCircleBorderWidth={0.5}
                centerLabelComponent={() => {
                    return (
                        <View style={{justifyContent: 'center', alignItems: 'center'}}>
                            <Text style={{fontSize: 32, fontFamily: 'PlayfairDisplay_400Regular', color: colors.text}}>
                                {Math.round(overallScore)}%
                            </Text>
                            <Text style={{fontSize: 12, color: colors.text, fontFamily: 'Lato_400Regular'}}>Overall</Text>
                        </View>
                    );
                }}
            />
            {renderLegendComponent()}
        </View>
            


        <View style={[styles.infoCard, { flex: 0, minHeight: 180, backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
            <ScrollView showsVerticalScrollIndicator={false}>
                <View style={{flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12}}>
                    <View style={[styles.iconBadge, { backgroundColor: colors.iconBadge }]}>
                        <Ionicons name="bulb" size={18} color={colors.text} />
                    </View>
                    <Text style={[styles.cardTitle, { color: colors.text }]}>Areas to Improve</Text>
                </View>
                <Text style={[styles.coachText, { color: colors.text }]}>
                    {finalScores.toImprove || "Great job! No specific areas to improve detected."}
                </Text>

                {finalScores.weaknesses && finalScores.weaknesses.length > 0 && (
                    <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 15}}>
                        {finalScores.weaknesses.map((weakness, index) => (
                            <View key={index} style={[styles.weaknessTag, { backgroundColor: isDark ? 'rgba(46,74,62,0.5)' : 'rgba(212, 226, 212, 0.5)', borderColor: colors.tagBorder }]}>
                                <Text style={[styles.weaknessText, { color: colors.text }]}>{weakness}</Text>
                            </View>
                        ))}
                    </View>
                )}
            </ScrollView>

            {answerlist.length === 0 && (
                <Text style={{fontFamily: 'Lato_400Regular', color: colors.text, opacity: 0.5}}>No data yet</Text>
            )}
        </View>

        <View style={{width: "90%"}}>
            <OrganicCard
                title="Finish Session"
                onPress={handlerestart}
                color={isDark ? '#4A5568' : organicTheme.charcoal}
                textColor={isDark ? colors.text : organicTheme.bone}
                height={50}
                borderRadius={20}
                fontSize={17}
                showArrow={false}
                icon={<Ionicons name="home" size={18} color={isDark ? colors.text : organicTheme.bone} />}
            />
        </View>
    </ScrollView>
)}
    </View>
    </KeyboardAvoidingView>
    </LinearGradient>
    );
}

const styles = StyleSheet.create({
    container:{
        flex: 1,
    },
    // Header styles matching main.tsx
    headerSection: {
        paddingHorizontal: 24,
        paddingTop: 50,
        paddingBottom: 10,
    },
    tagContainer: {
        borderWidth: 1,
        borderColor: 'rgba(44, 62, 80, 0.1)',
        alignSelf: 'flex-start',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 50,
        marginBottom: 12,
    },
    tagText: {
        fontSize: 10,
        fontFamily: 'Lato_400Regular',
        textTransform: 'uppercase',
        letterSpacing: 1.5,
        color: organicTheme.dark,
    },
    heroTitle: {
        fontSize: 38,
        fontFamily: 'PlayfairDisplay_400Regular',
        color: organicTheme.dark,
        lineHeight: 44,
    },
    heroTitleItalic: {
        fontFamily: 'PlayfairDisplay_400Regular_Italic',
        fontSize: 46,
    },
    heroSubtitle: {
        fontSize: 15,
        fontFamily: 'Lato_400Regular',
        color: organicTheme.dark,
        opacity: 0.6,
        marginTop: 8,
        lineHeight: 22,
    },
    contentContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'flex-start',
        width: '100%',
        gap: 15,
        paddingTop: 15,
    },
    // Info card — organic style (no LinearGradient, uses transparent white)
    infoCard: {
        width: '92%',
        flex: 1,
        backgroundColor: 'rgba(255, 255, 255, 0.55)',
        borderWidth: 1,
        borderColor: 'rgba(44, 62, 80, 0.08)',
        borderRadius: 24,
        padding: 22,
    },
    iconBadge: {
        backgroundColor: 'rgba(255,255,255,0.6)',
        padding: 8,
        borderRadius: 12,
    },
    cardTitle: {
        fontSize: 18,
        color: organicTheme.dark,
        fontFamily: 'PlayfairDisplay_400Regular_Italic',
    },
    cardBody: {
        fontSize: 15,
        color: organicTheme.dark,
        lineHeight: 22,
        fontFamily: 'Lato_400Regular',
    },
    settingsRow: {
        flexDirection: 'row',
        justifyContent: 'center',
        width: '92%',
        alignItems: 'center',
        gap: 12,
    },
    inputSection: {
        width: '100%',
        alignItems: 'center',
        gap: 16,
        marginTop: 10,
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255, 255, 255, 0.7)',
        borderWidth: 1,
        borderColor: 'rgba(44, 62, 80, 0.12)',
        borderRadius: 16,
        paddingHorizontal: 16,
        height: 52,
        width: '90%',
    },
    input: {
        flex: 1,
        fontFamily: 'Lato_400Regular',
        fontSize: 15,
        color: organicTheme.dark,
    },
    errorContainer: {
        backgroundColor: 'rgba(192, 57, 43, 0.08)',
        borderWidth: 1,
        borderColor: 'rgba(192, 57, 43, 0.2)',
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 10,
    },
    errorText: {
        color: '#922B21',
        fontFamily: 'Lato_400Regular',
        fontSize: 13,
    },
    smallPrint: {
        fontSize: 12,
        fontFamily: 'Lato_400Regular',
        opacity: 0.8,
        textAlign: 'center',
        width: '90%',
    },
    pageTitle: {
        fontSize: 28,
        color: organicTheme.dark,
        fontFamily: 'PlayfairDisplay_400Regular_Italic',
        marginBottom: 5,
    },
    progressContainer: {
        width: '100%',
        height: 6,
        backgroundColor: 'rgba(44, 62, 80, 0.1)',
        borderRadius: 10,
        overflow: 'hidden',
    },
    progressBar: {
        height: '100%',
        backgroundColor: organicTheme.charcoal,
        borderRadius: 10,
    },
    progressText: {
        color: organicTheme.dark,
        fontFamily: 'Lato_400Regular',
        fontSize: 13,
        opacity: 0.7,
    },
    timerContainer: {
        alignItems: 'center',
        gap: 12,
    },
    timerText: {
        fontSize: 72,
        fontFamily: 'PlayfairDisplay_400Regular',
        color: organicTheme.dark,
    },
    timerLabel: {
        fontSize: 22,
        color: organicTheme.dark,
        fontFamily: 'PlayfairDisplay_400Regular_Italic',
    },
    pulsingDot: {
        fontSize: 50,
        color: organicTheme.charcoal,
    },
    focusCard: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 10,
        backgroundColor: 'rgba(255, 255, 255, 0.5)',
        padding: 14,
        borderRadius: 14,
    },
    coachText: {
        fontSize: 15,
        color: organicTheme.dark,
        lineHeight: 24,
        fontFamily: 'Lato_400Regular',
        opacity: 0.7,
    },
    weaknessTag: {
        backgroundColor: 'rgba(212, 226, 212, 0.5)',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 10,
        borderWidth: 0.5,
        borderColor: 'rgba(44, 62, 80, 0.1)',
    },
    weaknessText: {
        fontSize: 12,
        color: organicTheme.dark,
        fontFamily: 'Lato_400Regular',
        fontWeight: '600',
    },
})
