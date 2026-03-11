import React, { useContext, useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, SafeAreaView, TouchableOpacity, Image, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme';
import { AuthContext } from '../createContext';
import { db } from '../firebase';
import { collection, query, getDocs, where, orderBy, Timestamp, limit } from 'firebase/firestore';
import DashboardCard from '../components/DashboardCard';
import StatCard from '../components/StatCard';
import { Svg, Rect, LinearGradient as SvgGradient, Stop, Defs } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';

const Dashboard = ({ navigation }) => {
    const { user, userData } = useContext(AuthContext);
    const [counts, setCounts] = useState({
        surveys: 0,
        pending: 0,
        completed: 0
    });
    const [chartData, setChartData] = useState([0, 0, 0, 0, 0, 0, 0]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!user) return;

        const fetchData = async () => {
            try {
                setLoading(true);

                // 1. Buscar formulários (com status) para o usuário logado
                const formsQ = query(collection(db, 'formularios'), where('userId', '==', user.uid));
                const formsSnapshot = await getDocs(formsQ);
                const formsData = formsSnapshot.docs.map(doc => doc.data());

                // 2. Buscar caderno-teste para o usuário logado
                const surveysQ = query(collection(db, 'caderno-teste'), where('userId', '==', user.uid));
                const surveysSnapshot = await getDocs(surveysQ);
                const surveysData = surveysSnapshot.docs.map(doc => doc.data());

                const totalSurveys = formsData.length + surveysData.length;
                const pending = formsData.filter(f => f.status === 'pendente').length;
                const completed = formsData.filter(f => f.status === 'concluido').length;

                setCounts({
                    surveys: totalSurveys,
                    pending: pending,
                    completed: completed
                });

                // 3. Lógica do Gráfico de Atividade (últimos 7 dias)
                const last7Days = Array(7).fill(0);
                const today = new Date();
                today.setHours(23, 59, 59, 999);

                const sevenDaysAgo = new Date();
                sevenDaysAgo.setDate(today.getDate() - 6);
                sevenDaysAgo.setHours(0, 0, 0, 0);

                // Combinar todos os registros com data
                const allRecords = [...formsData, ...surveysData];

                allRecords.forEach(record => {
                    const ts = record.timestamp || record.createdAt;
                    if (ts) {
                        const date = ts.toDate();
                        if (date >= sevenDaysAgo && date <= today) {
                            const diffDays = Math.floor((today - date) / (1000 * 60 * 60 * 24));
                            const index = 6 - diffDays; // 0 para 6 dias atrás, 6 para hoje
                            if (index >= 0 && index < 7) {
                                last7Days[index]++;
                            }
                        }
                    }
                });

                // Escalar os dados para o gráfico (max height 100 para o SVG de 150)
                const maxVal = Math.max(...last7Days, 1);
                const scaledData = last7Days.map(v => (v / maxVal) * 100 + 10); // +10 para altura mínima
                setChartData(scaledData);

            } catch (error) {
                console.error("Erro ao carregar dados dinâmicos:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [user]);

    const stats = [
        { label: 'Total Geral', value: counts.surveys.toString(), color: '#4158D0', icon: <Ionicons name="documents" size={20} color="white" /> },
        { label: 'Pendentes', value: counts.pending.toString(), color: '#FF8C00', icon: <Ionicons name="time" size={20} color="white" /> },
        { label: 'Concluídos', value: counts.completed.toString(), color: '#00C853', icon: <Ionicons name="checkmark-circle" size={20} color="white" /> },
    ];

    const barWidth = 24;
    const gap = 12;

    return (
        <SafeAreaView style={styles.safeArea}>
            <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
                {/* Header Section */}
                <View style={styles.header}>
                    <View style={styles.headerTextContainer}>
                        <Text style={styles.greeting}>Bom dia,</Text>
                        <Text style={styles.subGreeting}>{userData?.fullName || 'Usuário'}!</Text>
                    </View>
                    <TouchableOpacity style={styles.profileButton} onPress={() => navigation.navigate('ProfileScreen')}>
                        {userData?.photoURL ? (
                            <Image source={{ uri: userData.photoURL }} style={styles.avatar} />
                        ) : (
                            <View style={styles.avatarPlaceholder}>
                                <Ionicons name="person" size={24} color="white" />
                            </View>
                        )}
                    </TouchableOpacity>
                </View>

                {/* Main Banner Card */}
                <LinearGradient
                    colors={['#4158D0', '#C850C0']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.banner}
                >
                    <View style={styles.bannerTextContainer}>
                        <Text style={styles.bannerTitle}>Acompanhe seus relatórios diários em tempo real.</Text>
                        <TouchableOpacity
                            style={styles.bannerButton}
                            onPress={() => navigation.navigate('TabHome')}
                        >
                            <Text style={styles.bannerButtonText}>Ver Detalhes</Text>
                        </TouchableOpacity>
                    </View>
                    <View style={styles.bannerIconContainer}>
                        <Ionicons name="rocket" size={70} color="white" opacity={0.4} />
                    </View>
                </LinearGradient>

                {/* Stats Row */}
                <Text style={styles.sectionTitle}>Acesso Rápido</Text>
                <View style={styles.quickActions}>
                    <TouchableOpacity
                        style={styles.quickActionBtn}
                        onPress={() => navigation.navigate('Survey')}
                    >
                        <LinearGradient
                            colors={['#4158D0', '#C850C0']}
                            style={styles.quickActionGradient}
                        >
                            <Ionicons name="clipboard" size={24} color="white" />
                        </LinearGradient>
                        <Text style={styles.quickActionText}>Vídeo Polícia</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={styles.quickActionBtn}
                        onPress={() => navigation.navigate('CCTVActivationReport')}
                    >
                        <LinearGradient
                            colors={['#FF8C00', '#FF5F6D']}
                            style={styles.quickActionGradient}
                        >
                            <Ionicons name="construct" size={24} color="white" />
                        </LinearGradient>
                        <Text style={styles.quickActionText}>Ativação CFTV</Text>
                    </TouchableOpacity>
                </View>

                <Text style={styles.sectionTitle}>Seu Progresso</Text>
                {loading ? (
                    <ActivityIndicator color={theme.colors.primary} style={{ marginVertical: 20 }} />
                ) : (
                    <View style={styles.statsRow}>
                        {stats.map((stat, index) => (
                            <StatCard key={index} {...stat} />
                        ))}
                    </View>
                )}

                {/* Chart Section */}
                <View style={styles.chartCard}>
                    <Text style={styles.chartTitle}>Atividade Semanal</Text>
                    <View style={styles.chartContainer}>
                        <Svg height="150" width="100%">
                            <Defs>
                                <SvgGradient id="grad" x1="0" y1="0" x2="0" y2="1">
                                    <Stop offset="0" stopColor={theme.colors.primary} stopOpacity="1" />
                                    <Stop offset="1" stopColor={theme.colors.secondary} stopOpacity="1" />
                                </SvgGradient>
                            </Defs>
                            {chartData.map((val, i) => (
                                <Rect
                                    key={i}
                                    x={i * (barWidth + gap) + 35}
                                    y={150 - val}
                                    width={barWidth}
                                    height={val}
                                    fill="url(#grad)"
                                    rx={6}
                                />
                            ))}
                        </Svg>
                    </View>
                    <View style={styles.chartLabels}>
                        {(() => {
                            const days = ['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SAB', 'DOM'];
                            const todayIdx = (new Date().getDay() + 6) % 7; // 0 para Segunda, 6 para Domingo
                            const labels = [];
                            for (let i = 0; i < 7; i++) {
                                labels.push(days[(todayIdx - (6 - i) + 7) % 7]);
                            }
                            return labels.map((day, i) => (
                                <Text key={i} style={styles.chartLabelText}>{day}</Text>
                            ));
                        })()}
                    </View>
                </View>

                {/* Recent Activities */}
                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Objetivos Atuais</Text>
                    <TouchableOpacity onPress={() => navigation.navigate('Forum')}>
                        <Text style={styles.seeAll}>Fórum</Text>
                    </TouchableOpacity>
                </View>

                <DashboardCard
                    title="Caderno-teste"
                    subtitle="Revisar pesquisas de campo recentes"
                    onPress={() => navigation.navigate('TabHome')}
                    icon={<Ionicons name="chevron-forward" size={20} color={theme.colors.secondaryText} />}
                    color={theme.colors.primary}
                />
                <DashboardCard
                    title="Vídeo Polícia"
                    subtitle="Verificar sessões gravadas"
                    onPress={() => navigation.navigate('TabProfile')}
                    icon={<Ionicons name="chevron-forward" size={20} color={theme.colors.secondaryText} />}
                    color={theme.colors.danger}
                />
                <DashboardCard
                    title="Monitoramento CFTV"
                    subtitle="Feed de câmeras em tempo real"
                    onPress={() => navigation.navigate('TabSettings')}
                    icon={<Ionicons name="chevron-forward" size={20} color={theme.colors.secondaryText} />}
                    color={theme.colors.secondary}
                />

                <View style={{ height: 30 }} />
            </ScrollView>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: theme.colors.background,
    },
    container: {
        padding: theme.spacing.medium,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: theme.spacing.large,
        paddingTop: 10,
    },
    headerTextContainer: {
        flex: 1,
    },
    greeting: {
        fontSize: 14,
        color: theme.colors.secondaryText,
        fontWeight: '500',
    },
    subGreeting: {
        fontSize: 22,
        fontWeight: 'bold',
        color: theme.colors.text,
    },
    profileButton: {
        marginLeft: 10,
    },
    avatar: {
        width: 50,
        height: 50,
        borderRadius: 25,
        borderWidth: 2,
        borderColor: theme.colors.primary,
    },
    avatarPlaceholder: {
        width: 50,
        height: 50,
        borderRadius: 25,
        backgroundColor: theme.colors.border,
        justifyContent: 'center',
        alignItems: 'center',
    },
    banner: {
        backgroundColor: '#6C63FF',
        borderRadius: theme.borderRadius.large,
        padding: theme.spacing.large,
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: theme.spacing.large,
        ...theme.shadows.medium,
    },
    bannerTextContainer: {
        flex: 1,
    },
    bannerTitle: {
        color: 'white',
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: theme.spacing.medium,
    },
    bannerButton: {
        backgroundColor: 'rgba(255,255,255,0.2)',
        paddingVertical: 8,
        paddingHorizontal: 15,
        borderRadius: 20,
        alignSelf: 'flex-start',
    },
    bannerButtonText: {
        color: 'white',
        fontSize: 12,
        fontWeight: '600',
    },
    bannerIconContainer: {
        marginLeft: 10,
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: theme.spacing.medium,
        marginBottom: theme.spacing.small,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: theme.colors.text,
        marginBottom: theme.spacing.small,
    },
    seeAll: {
        color: theme.colors.primary,
        fontWeight: '600',
    },
    statsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: theme.spacing.medium,
    },
    chartCard: {
        backgroundColor: theme.colors.card,
        borderRadius: theme.borderRadius.large,
        padding: theme.spacing.medium,
        marginBottom: theme.spacing.large,
        ...theme.shadows.light,
    },
    chartTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: theme.colors.text,
        marginBottom: theme.spacing.medium,
    },
    chartContainer: {
        alignItems: 'center',
        height: 160,
        paddingTop: 10,
    },
    chartLabels: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: 30,
        marginTop: 10,
    },
    chartLabelText: {
        fontSize: 10,
        color: theme.colors.secondaryText,
        fontWeight: '600',
    },
    quickActions: {
        flexDirection: 'row',
        paddingHorizontal: theme.spacing.medium,
        marginBottom: theme.spacing.medium,
    },
    quickActionBtn: {
        alignItems: 'center',
        marginRight: 20,
    },
    quickActionGradient: {
        width: 60,
        height: 60,
        borderRadius: 30,
        justifyContent: 'center',
        alignItems: 'center',
        ...theme.shadows.medium,
    },
    quickActionText: {
        marginTop: 8,
        fontSize: 12,
        fontWeight: 'bold',
        color: theme.colors.text,
    },
});

export default Dashboard;
