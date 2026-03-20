import React, { useState, useContext, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, SafeAreaView, Alert, ActivityIndicator, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme';
import { AuthContext } from '../createContext';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { db, storage } from '../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import * as FileSystem from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import Signature from 'react-native-signature-canvas';
import { useActionSheet } from '@expo/react-native-action-sheet';
import FormField from '../components/FormField';
import CCTVTemplate from '../utils/CCTVTemplate';

const CCTVActivationReport = ({ navigation }) => {
    const { user, userData } = useContext(AuthContext);
    const { showActionSheetWithOptions } = useActionSheet();
    const signatureRef = useRef(null);
    const [step, setStep] = useState(1);
    const totalSteps = 6;

    // Phase 1: Header & Objective
    const [unidade, setUnidade] = useState('');
    const [dataRelatorio, setDataRelatorio] = useState(new Date().toLocaleDateString('pt-BR'));
    const [tecnicos, setTecnicos] = useState(userData?.fullName || '');
    const [objetivo, setObjetivo] = useState('Realizar visita técnica para instalação de infra, instalação de câmeras e configuração do sistema de CFTV, em atendimento');

    // Phase 2: Atividades Desenvolvidas
    const [atividades, setAtividades] = useState('');

    // Phase 3: Observações
    const [observacoes, setObservacoes] = useState('');

    // Phase 4: Relatório Fotográfico
    const [fotos, setFotos] = useState([]);

    // Phase 5: Rede e Usuários
    const [redeNVR, setRedeNVR] = useState({ ip: '192.168.1.99', mask: '255.255.255.0', gateway: '192.168.1.1' });
    const [redeCam, setRedeCam] = useState({ range: '192.168.1.2 - 192.168.1.10', mask: '255.255.255.0', gateway: '192.168.1.1' });
    const [adminUser, setAdminUser] = useState({ user: 'admin', pass: '5gt0VMSSP@' });

    // Phase 5: Assinatura
    const [signature, setSignature] = useState(null);
    const [showSignature, setShowSignature] = useState(false);

    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (userData && !tecnicos) {
            setTecnicos(userData.fullName);
        }
    }, [userData]);

    const nextStep = () => {
        if (step < totalSteps) setStep(step + 1);
    };

    const prevStep = () => {
        if (step > 1) setStep(step - 1);
    };

    const renderHeader = () => (
        <View style={styles.header}>
            <TouchableOpacity onPress={() => step === 1 ? navigation.goBack() : prevStep()}>
                <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
            </TouchableOpacity>
            <View style={styles.headerTitleContainer}>
                <Text style={styles.headerTitle}>Ativação CFTV</Text>
                <Text style={styles.headerSubtitle}>Fase {step} de {totalSteps}</Text>
            </View>
            <View style={{ width: 24 }} />
        </View>
    );

    const renderProgressBar = () => (
        <View style={styles.progressContainer}>
            <View style={[styles.progressBar, { width: `${(step / totalSteps) * 100}%` }]} />
        </View>
    );

    const renderStep1 = () => (
        <View style={styles.stepContainer}>
            <Text style={styles.stepTitle}>1. Cabeçalho e Objetivo</Text>
            <View style={styles.card}>
                <FormField label="Unidade" value={unidade} onChangeText={setUnidade} placeholder="Ex: DPT - Departamento de Policia Técnica" />
                <FormField label="Data" value={dataRelatorio} onChangeText={setDataRelatorio} />
                <FormField label="Técnicos SGTO" value={tecnicos} onChangeText={setTecnicos} />
                <FormField label="Objetivo" value={objetivo} onChangeText={setObjetivo} textArea />
            </View>
        </View>
    );

    const renderStep2 = () => (
        <View style={styles.stepContainer}>
            <Text style={styles.stepTitle}>2. Atividades Desenvolvidas</Text>
            <View style={styles.card}>
                <TouchableOpacity
                    style={styles.suggestionButton}
                    onPress={() => setAtividades(`Na unidade ${unidade}, foram instaladas 06 (seis) câmeras e 01 (Um) NVR da marca Hikvision...`)}
                >
                    <Text style={styles.suggestionText}>Usar Texto Padrão</Text>
                </TouchableOpacity>
                <FormField label="Descrição" value={atividades} onChangeText={setAtividades} placeholder="Descreva as atividades realizadas..." textArea />
            </View>
        </View>
    );

    const renderStep3 = () => (
        <View style={styles.stepContainer}>
            <Text style={styles.stepTitle}>3. Observações</Text>
            <View style={styles.card}>
                <TouchableOpacity
                    style={styles.suggestionButton}
                    onPress={() => setObservacoes(`Informo que, na unidade, foram configuradas as câmeras conforme solicitação. O NVR ficou instalado em local seguro...`)}
                >
                    <Text style={styles.suggestionText}>Usar Sugestão</Text>
                </TouchableOpacity>
                <FormField label="Observações Extra" value={observacoes} onChangeText={setObservacoes} placeholder="Adicione observações importantes..." textArea />
            </View>
        </View>
    );

    const pickImage = async (useCamera = false) => {
        try {
            const { status: cameraStatus } = await ImagePicker.requestCameraPermissionsAsync();
            const { status: libraryStatus } = await ImagePicker.requestMediaLibraryPermissionsAsync();

            if (cameraStatus !== 'granted' || libraryStatus !== 'granted') {
                Alert.alert('Permissão Negada', 'Precisamos de acesso para capturar imagens.');
                return;
            }

            let result;
            const options = {
                mediaTypes: ImagePicker.MediaTypeOptions.Images,
                quality: 0.7,
            };

            if (useCamera) {
                result = await ImagePicker.launchCameraAsync(options);
            } else {
                result = await ImagePicker.launchImageLibraryAsync(options);
            }

            if (result.canceled) return;

            setLoading(true);

            // Obter localização com tratamento robusto
            let locationData = "Localização indisponível";
            try {
                const { status: locStatus } = await Location.requestForegroundPermissionsAsync();
                if (locStatus === 'granted') {
                    const loc = await Promise.race([
                        Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
                        new Promise((_, reject) => setTimeout(() => reject(new Error('GPS timeout')), 5000))
                    ]);
                    locationData = `Lat: ${loc.coords.latitude.toFixed(6)}, Long: ${loc.coords.longitude.toFixed(6)}`;
                }
            } catch (locErr) {
                locationData = "GPS indisponível";
            }

            const newPhoto = {
                uri: result.assets[0].uri,
                location: locationData,
                timestamp: new Date().toLocaleString('pt-BR'),
                descricao: ''
            };
            setFotos(prev => [...prev, newPhoto]);
        } catch (err) {
            console.error("Erro ao capturar foto:", err);
            Alert.alert("Erro", "Falha ao processar imagem: " + (err.message || 'Erro desconhecido'));
        } finally {
            setLoading(false);
        }
    };

    const handleAddPhoto = () => {
        const options = ['Tirar Foto', 'Escolher da Galeria', 'Cancelar'];
        const cancelButtonIndex = 2;

        showActionSheetWithOptions({ options, cancelButtonIndex }, (buttonIndex) => {
            if (buttonIndex === 0) pickImage(true);
            else if (buttonIndex === 1) pickImage(false);
        });
    };

    const removePhoto = (index) => {
        setFotos(prev => prev.filter((_, i) => i !== index));
    };

    const updatePhotoDescription = (index, text) => {
        setFotos(prev => prev.map((f, i) => i === index ? { ...f, descricao: text } : f));
    };

    const renderStep4 = () => (
        <View style={styles.stepContainer}>
            <Text style={styles.stepTitle}>4. Relatório Fotográfico</Text>
            <View style={styles.photoGrid}>
                <TouchableOpacity style={styles.addPhotoCard} onPress={handleAddPhoto}>
                    {loading ? <ActivityIndicator color={theme.colors.primary} /> : (
                        <>
                            <Ionicons name="camera" size={30} color={theme.colors.primary} />
                            <Text style={styles.addPhotoText}>Adicionar</Text>
                        </>
                    )}
                </TouchableOpacity>
                {fotos.map((foto, index) => (
                    <View key={index} style={styles.photoCard}>
                        <View style={styles.photoWrapper}>
                            <Image source={{ uri: foto.uri }} style={styles.photo} />
                            <TouchableOpacity style={styles.removeBtn} onPress={() => removePhoto(index)}>
                                <Ionicons name="close-circle" size={24} color={theme.colors.danger} />
                            </TouchableOpacity>
                        </View>
                        <View style={styles.photoInfoBox}>
                            <Text style={styles.photoMetaText}>{foto.location}</Text>
                            <Text style={styles.photoMetaText}>{foto.timestamp}</Text>
                            <TextInput
                                style={styles.photoDescInput}
                                placeholder="Descrição da foto..."
                                placeholderTextColor="#999"
                                value={foto.descricao}
                                onChangeText={(t) => updatePhotoDescription(index, t)}
                            />
                        </View>
                    </View>
                ))}
            </View>
        </View>
    );

    const renderStep5 = () => (
        <View style={styles.stepContainer}>
            <Text style={styles.stepTitle}>5. Configuração e Assinatura</Text>
            <View style={styles.card}>
                <FormField sectionLabel="Rede NVR" />
                <FormField label="IP" value={redeNVR.ip} onChangeText={t => setRedeNVR({ ...redeNVR, ip: t })} placeholder="IP" />

                <FormField sectionLabel="Rede Câmeras" />
                <FormField label="Range de IP" value={redeCam.range} onChangeText={t => setRedeCam({ ...redeCam, range: t })} placeholder="Range de IP" />

                <FormField sectionLabel="Credenciais Admin" />
                <FormField label="Usuário" value={adminUser.user} onChangeText={t => setAdminUser({ ...adminUser, user: t })} placeholder="Usuário" />
                <FormField label="Senha" value={adminUser.pass} onChangeText={t => setAdminUser({ ...adminUser, pass: t })} placeholder="Senha" />

                <Text style={styles.sectionLabel}>Assinatura Técnica</Text>
                {signature ? (
                    <View style={styles.signaturePreviewContainer}>
                        <Image source={{ uri: signature }} style={styles.signaturePreview} />
                        <TouchableOpacity onPress={() => setSignature(null)}>
                            <Text style={styles.clearSignature}>Limpar</Text>
                        </TouchableOpacity>
                    </View>
                ) : (
                    <TouchableOpacity
                        style={styles.signatureBtn}
                        onPress={() => setShowSignature(true)}
                    >
                        <Ionicons name="pencil" size={20} color={theme.colors.primary} />
                        <Text style={styles.signatureBtnText}>Assinar Agora</Text>
                    </TouchableOpacity>
                )}
            </View>
        </View>
    );

    const renderStep6 = () => (
        <View style={styles.stepContainer}>
            <Text style={styles.stepTitle}>6. Pré-visualização e Resumo</Text>
            <View style={styles.card}>
                <View style={styles.previewItem}>
                    <Text style={styles.previewLabel}>Unidade:</Text>
                    <Text style={styles.previewValue}>{unidade || 'Não inf.'}</Text>
                </View>
                <View style={styles.previewItem}>
                    <Text style={styles.previewLabel}>Data:</Text>
                    <Text style={styles.previewValue}>{dataRelatorio}</Text>
                </View>
                <View style={styles.previewItem}>
                    <Text style={styles.previewLabel}>Técnicos:</Text>
                    <Text style={styles.previewValue}>{tecnicos}</Text>
                </View>
                <View style={styles.previewItem}>
                    <Text style={styles.previewLabel}>Objetivo:</Text>
                    <Text style={styles.previewValue} numberOfLines={2}>{objetivo}</Text>
                </View>
                <View style={styles.previewItem}>
                    <Text style={styles.previewLabel}>Fotos:</Text>
                    <Text style={styles.previewValue}>{fotos.length} fotos anexadas</Text>
                </View>
                <View style={styles.previewItem}>
                    <Text style={styles.previewLabel}>Configuração IP:</Text>
                    <Text style={styles.previewValue}>{redeNVR.ip}</Text>
                </View>
                <View style={styles.previewItem}>
                    <Text style={styles.previewLabel}>Assinatura:</Text>
                    <Text style={[styles.previewValue, { color: signature ? theme.colors.success : theme.colors.danger }]}>
                        {signature ? 'CONCLUÍDA' : 'PENDENTE'}
                    </Text>
                </View>

                {signature && (
                    <View style={styles.previewSignatureBox}>
                        <Image source={{ uri: signature }} style={styles.previewSignatureImg} />
                    </View>
                )}

                <View style={styles.previewNotice}>
                    <Ionicons name="information-circle" size={20} color={theme.colors.primary} />
                    <Text style={styles.previewNoticeText}>
                        Ao clicar em "Gerar PDF", o relatório será salvo no sistema e o arquivo será aberto para compartilhamento.
                    </Text>
                </View>
            </View>
        </View>
    );

    const handleSignature = (signatureBase64) => {
        setSignature(signatureBase64);
        setShowSignature(false);
    };

    const generatePDF = async () => {
        setLoading(true);
        try {
            // 1. Salvar no Firestore primeiro
            const docRef = await addDoc(collection(db, 'ativacao-cftv'), {
                unidade, dataRelatorio, tecnicos, objetivo, atividades, observacoes,
                redeNVR, redeCam, adminUser,
                assinatura: signature,
                fotos: fotos.map(f => ({ location: f.location, timestamp: f.timestamp })),
                userId: user.uid,
                timestamp: serverTimestamp()
            });

            // 2. Lógica de logos (Converter para Base64 para garantir exibição no PDF)
            let sgtoLogoUri = "";
            let brasaoUri = "";
            try {
                const resolvedSgto = Image.resolveAssetSource(require('../assets/sgto.png'));
                if (resolvedSgto.uri.startsWith('file') || !resolvedSgto.uri.startsWith('http')) {
                    const sgtoBase64 = await FileSystem.readAsStringAsync(resolvedSgto.uri, { encoding: FileSystem.EncodingType.Base64 });
                    sgtoLogoUri = `data:image/png;base64,${sgtoBase64}`;
                } else {
                    sgtoLogoUri = resolvedSgto.uri;
                }

                const resolvedBrasao = Image.resolveAssetSource(require('../assets/brasao_bahia.png'));
                if (resolvedBrasao.uri.startsWith('file') || !resolvedBrasao.uri.startsWith('http')) {
                    const brasaoBase64 = await FileSystem.readAsStringAsync(resolvedBrasao.uri, { encoding: FileSystem.EncodingType.Base64 });
                    brasaoUri = `data:image/png;base64,${brasaoBase64}`;
                } else {
                    brasaoUri = resolvedBrasao.uri;
                }
            } catch (logoErr) {
                console.warn("Erro ao converter logos para Base64:", logoErr);
                // Fallback para URIs normais se falhar
                sgtoLogoUri = Image.resolveAssetSource(require('../assets/sgto.png')).uri;
                brasaoUri = Image.resolveAssetSource(require('../assets/brasao_bahia.png')).uri;
            }

            // 3. Lógica de geração de PDF Refinada via Template Externo
            const html = CCTVTemplate({
                unidade, dataRelatorio, tecnicos, objetivo, atividades, observacoes,
                fotos, redeNVR, redeCam, adminUser, signature,
                sgtoLogo: sgtoLogoUri,
                brasaoLogo: brasaoUri
            });

            const { uri } = await Print.printToFileAsync({ html });
            await Sharing.shareAsync(uri);
            Alert.alert("Sucesso", "Relatório salvo e PDF gerado!");
            navigation.goBack();
        } catch (error) {
            console.error(error);
            Alert.alert("Erro", "Falha no processo: " + error.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <SafeAreaView style={styles.safeArea}>
            {renderHeader()}
            {renderProgressBar()}
            <ScrollView contentContainerStyle={styles.scrollContent}>
                {step === 1 && renderStep1()}
                {step === 2 && renderStep2()}
                {step === 3 && renderStep3()}
                {step === 4 && renderStep4()}
                {step === 5 && renderStep5()}
                {step === 6 && renderStep6()}
            </ScrollView>

            <View style={styles.footer}>
                {step > 1 && (
                    <TouchableOpacity style={styles.prevButton} onPress={prevStep}>
                        <Text style={styles.prevButtonText}>Anterior</Text>
                    </TouchableOpacity>
                )}
                <TouchableOpacity
                    style={styles.nextButton}
                    onPress={step === totalSteps ? generatePDF : nextStep}
                    disabled={loading}
                >
                    {loading ? <ActivityIndicator color="white" /> : (
                        <Text style={styles.nextButtonText}>{step === totalSteps ? 'Gerar PDF' : 'Próximo'}</Text>
                    )}
                </TouchableOpacity>
            </View>

            {showSignature && (
                <View style={styles.signatureOverlay}>
                    <View style={styles.signatureHeader}>
                        <Text style={styles.signatureTitle}>Assinatura Técnica</Text>
                        <TouchableOpacity onPress={() => setShowSignature(false)}>
                            <Ionicons name="close" size={28} color="white" />
                        </TouchableOpacity>
                    </View>
                    <Signature
                        ref={signatureRef}
                        onOK={handleSignature}
                        onEmpty={() => Alert.alert("Vazio", "Por favor, assine antes de confirmar.")}
                        descriptionText="Assine aqui"
                        clearText="Limpar"
                        confirmText="Confirmar"
                        autoClear={false}
                        imageType="image/png"
                        webStyle={`.m-signature-pad--footer { display: none; margin: 0; }`}
                    />
                    <View style={styles.signatureFooter}>
                        <TouchableOpacity
                            style={[styles.signatureModalBtn, { backgroundColor: theme.colors.danger }]}
                            onPress={() => signatureRef.current?.clearSignature()}
                        >
                            <Text style={styles.signatureModalBtnText}>Limpar</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.signatureModalBtn, { backgroundColor: theme.colors.success }]}
                            onPress={() => signatureRef.current?.readSignature()}
                        >
                            <Text style={styles.signatureModalBtnText}>Confirmar Assinatura</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowSignature(false)}>
                            <Text style={styles.cancelBtnText}>Cancelar</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            )}
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: theme.colors.background },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: theme.spacing.medium, backgroundColor: 'white' },
    headerTitleContainer: { alignItems: 'center' },
    headerTitle: { fontSize: 18, fontWeight: 'bold', color: theme.colors.text },
    headerSubtitle: { fontSize: 12, color: theme.colors.secondaryText },
    progressContainer: { height: 4, backgroundColor: '#E0E0E0', width: '100%' },
    progressBar: { height: '100%', backgroundColor: theme.colors.primary },
    scrollContent: { padding: theme.spacing.medium },
    stepContainer: { flex: 1 },
    stepTitle: { fontSize: 20, fontWeight: 'bold', color: theme.colors.text, marginBottom: theme.spacing.medium },
    card: { backgroundColor: 'white', borderRadius: theme.borderRadius.large, padding: theme.spacing.medium, ...theme.shadows.light },
    label: { fontSize: 14, fontWeight: '600', color: theme.colors.secondaryText, marginTop: 10, marginBottom: 5 },
    sectionLabel: { fontSize: 15, fontWeight: 'bold', color: theme.colors.primary, marginTop: 15, marginBottom: 5 },
    input: { backgroundColor: theme.colors.background, borderRadius: theme.borderRadius.medium, padding: 12, fontSize: 15, color: theme.colors.text },
    textArea: { height: 100, textAlignVertical: 'top' },
    suggestionButton: { alignSelf: 'flex-end', marginBottom: 10 },
    suggestionText: { color: theme.colors.primary, fontWeight: 'bold', fontSize: 13 },
    footer: { flexDirection: 'row', padding: theme.spacing.medium, borderTopWidth: 1, borderTopColor: '#E0E0E0', backgroundColor: 'white' },
    prevButton: { flex: 1, height: 50, justifyContent: 'center', alignItems: 'center', marginRight: 10, borderRadius: theme.borderRadius.medium, borderWidth: 1, borderColor: theme.colors.border },
    prevButtonText: { color: theme.colors.secondaryText, fontWeight: 'bold' },
    nextButton: { flex: 2, height: 50, backgroundColor: theme.colors.primary, justifyContent: 'center', alignItems: 'center', borderRadius: theme.borderRadius.medium },
    nextButtonText: { color: 'white', fontWeight: 'bold', fontSize: 16 },
    photoGrid: { gap: 12 },
    photoCard: { backgroundColor: 'white', borderRadius: theme.borderRadius.medium, overflow: 'hidden', marginBottom: 8, ...theme.shadows.light },
    photoWrapper: { width: '100%', height: 180, position: 'relative' },
    photo: { width: '100%', height: '100%' },
    removeBtn: { position: 'absolute', top: 5, right: 5, zIndex: 10 },
    addPhotoCard: { width: '100%', height: 100, borderRadius: theme.borderRadius.medium, borderStyle: 'dashed', borderWidth: 2, borderColor: theme.colors.primary, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F0F7FF', marginBottom: 12 },
    addPhotoText: { fontSize: 12, fontWeight: '600', color: theme.colors.primary, marginTop: 4 },
    photoInfoBox: { padding: 8 },
    photoMetaText: { fontSize: 11, color: theme.colors.secondaryText, marginBottom: 2 },
    photoDescInput: { fontSize: 13, borderBottomWidth: 1, borderBottomColor: '#E0E0E0', paddingVertical: 4, marginTop: 4, color: theme.colors.text },
    signatureBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 15, borderRadius: theme.borderRadius.medium, borderStyle: 'dashed', borderWidth: 1, borderColor: theme.colors.primary, marginTop: 10 },
    signatureBtnText: { marginLeft: 10, color: theme.colors.primary, fontWeight: 'bold' },
    signaturePreviewContainer: { alignItems: 'center', marginTop: 10 },
    signaturePreview: { width: 200, height: 100, resizeMode: 'contain', backgroundColor: '#f9f9f9', borderRadius: 10 },
    clearSignature: { color: theme.colors.danger, marginTop: 5, fontWeight: 'bold' },
    signatureOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.95)', zIndex: 1000 },
    signatureHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, paddingTop: 50 },
    signatureTitle: { color: 'white', fontSize: 18, fontWeight: 'bold' },
    signatureFooter: { padding: 20, gap: 10 },
    signatureModalBtn: { padding: 15, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
    signatureModalBtnText: { color: 'white', fontWeight: 'bold', fontSize: 16 },
    cancelBtn: { padding: 15, alignItems: 'center' },
    cancelBtnText: { color: '#ccc', fontSize: 14 },
    // Preview Styles
    previewItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#f0f0f0',
    },
    previewLabel: {
        fontSize: 14,
        fontWeight: 'bold',
        color: theme.colors.secondaryText,
        flex: 1,
    },
    previewValue: {
        fontSize: 14,
        color: theme.colors.text,
        flex: 2,
        textAlign: 'right',
    },
    previewSignatureBox: {
        marginTop: 20,
        alignItems: 'center',
        padding: 10,
        backgroundColor: '#f9f9f9',
        borderRadius: 10,
    },
    previewSignatureImg: {
        width: 150,
        height: 75,
        resizeMode: 'contain',
    },
    previewNotice: {
        flexDirection: 'row',
        backgroundColor: '#E8F2FF',
        padding: 12,
        borderRadius: 10,
        marginTop: 20,
        alignItems: 'center',
    },
    previewNoticeText: {
        fontSize: 12,
        color: theme.colors.primary,
        marginLeft: 8,
        flex: 1,
        fontStyle: 'italic',
    },
});

export default CCTVActivationReport;
