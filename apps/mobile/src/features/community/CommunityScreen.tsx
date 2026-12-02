import { useTheme, Text, TextInput, type Colors } from '../../Theme';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  reportInputSchema,
  reportSchema,
  reportsSchema,
  sessionSchema,
  type Report,
} from '@bioatlas/contracts';
import type { ImagePickerAsset } from 'expo-image-picker';
import AttachmentPicker from '../media/AttachmentPicker';
import { uploadMedia, validateAttachment } from '../media/uploadMedia';
import { useSession } from '../../Session';
import { apiRequest } from '../../api';
import Map from '../../Map';
import MediaGallery from '../media/MediaGallery';

function Button({
  title,
  onPress,
  disabled = false,
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  const { colors } = useTheme();
  const s = createStyles(colors);

  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={[s.button, disabled && { opacity: 0.5 }]}
    >
      <Text style={s.buttonText}>{title}</Text>
    </Pressable>
  );
}
function Field({
  label,
  value,
  onChange,
  secure = false,
  numeric = false,
  multiline = false,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  secure?: boolean;
  numeric?: boolean;
  multiline?: boolean;
}) {
  const { colors } = useTheme();
  const s = createStyles(colors);

  return (
    <View style={{ gap: 5 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        style={[s.input, multiline && { minHeight: 90, textAlignVertical: 'top' }]}
        value={value}
        onChangeText={onChange}
        secureTextEntry={secure}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType={numeric ? 'numbers-and-punctuation' : 'default'}
        multiline={multiline}
        maxLength={multiline ? 2000 : 254}
      />
    </View>
  );
}
const statusLabels = {
  pending: 'Pendiente de revisión',
  approved: 'Aceptado para el catálogo',
  rejected: 'No aceptado',
};
export default function CommunityScreen() {
  const { colors } = useTheme();
  const s = createStyles(colors);

  const [mediaReport, setMediaReport] = useState<{ report: Report; own: boolean } | null>(null);
  const [attachment, setAttachment] = useState<ImagePickerAsset | null>(null);
  const [savedReport, setSavedReport] = useState<Report | null>(null);
  const { session, loading, save } = useSession();
  const client = useQueryClient();
  const [register, setRegister] = useState(false),
    [name, setName] = useState(''),
    [email, setEmail] = useState(''),
    [password, setPassword] = useState('');
  const [tab, setTab] = useState<'mine' | 'new' | 'admin'>('mine'),
    [offset, setOffset] = useState(0);
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState('');
  const [species, setSpecies] = useState(''),
    [description, setDescription] = useState(''),
    [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [latitude, setLatitude] = useState(''),
    [longitude, setLongitude] = useState('');
  const [reviewing, setReviewing] = useState<Report | null>(null),
    [note, setNote] = useState('');
  const reports = useQuery({
    queryKey: ['reports', session?.user.id, tab, offset],
    enabled: !!session && tab !== 'new',
    queryFn: async () =>
      reportsSchema.parse(
        await apiRequest(
          `${tab === 'admin' ? '/v1/admin/reports' : '/v1/reports/mine'}?offset=${offset}`,
          session?.token,
        ),
      ),
  });
  async function perform(action: () => Promise<void>) {
    setBusy(true);
    setMessage('');
    try {
      await action();
    } catch (error) {
      if ((error as { status?: number }).status === 401 && session) await save(null);
      setMessage(error instanceof Error ? error.message : 'No pudimos completar la solicitud.');
    } finally {
      setBusy(false);
    }
  }
  async function authenticate() {
    await perform(async () => {
      const result = sessionSchema.parse(
        await apiRequest(`/v1/auth/${register ? 'register' : 'login'}`, undefined, 'POST', {
          email: email.trim().toLowerCase(),
          password,
          ...(register ? { name } : {}),
        }),
      );
      await save(result);
      setPassword('');
      setTab('mine');
      setOffset(0);
    });
  }
  async function submit() {
    await perform(async () => {
      if (attachment) validateAttachment(attachment);
      if (!latitude.trim() || !longitude.trim())
        throw Error('Toca el mapa para elegir la ubicación o escribe las coordenadas.');
      const input = reportInputSchema.safeParse({
        scientificName: species,
        description,
        eventDate: date,
        latitude: Number(latitude.replace(',', '.')),
        longitude: Number(longitude.replace(',', '.')),
      });
      if (!input.success)
        throw Error(
          'Revisa los campos: descripción de al menos 10 caracteres, fecha válida sin futuro y coordenadas válidas.',
        );
      const report =
        savedReport ??
        reportSchema.parse(await apiRequest('/v1/reports', session!.token, 'POST', input.data));
      setSavedReport(report);
      if (attachment) {
        try {
          await uploadMedia(
            report.id,
            session!.token,
            attachment,
            `Avistamiento: ${report.scientificName}`.slice(0, 160),
          );
        } catch (error) {
          throw Error(
            `El avistamiento ya se guardó, pero el archivo no se pudo subir. Pulsa «Reintentar archivo» para enviarlo sin crear otro registro. ${error instanceof Error ? error.message : ''}`,
          );
        }
      }
      setSavedReport(null);
      setAttachment(null);
      setSpecies('');
      setDescription('');
      setLatitude('');
      setLongitude('');
      setTab('mine');
      setOffset(0);
      await client.invalidateQueries({ queryKey: ['reports'] });
      setMessage('Avistamiento enviado. Quedó pendiente de revisión.');
    });
  }
  async function review(status: 'approved' | 'rejected') {
    await perform(async () => {
      if (note.trim().length < 3) throw Error('Escribe una nota para explicar la decisión.');
      await apiRequest(`/v1/admin/reports/${reviewing!.id}`, session!.token, 'PATCH', {
        status,
        note,
      });
      setReviewing(null);
      setNote('');
      await Promise.all([
        client.invalidateQueries({ queryKey: ['reports'] }),
        client.invalidateQueries({ queryKey: ['observations'] }),
      ]);
      setMessage('Revisión guardada.');
    });
  }
  function changeTab(value: typeof tab) {
    setTab(value);
    setOffset(0);
    setMessage('');
    setReviewing(null);
  }
  const point =
    latitude &&
    longitude &&
    Number.isFinite(Number(latitude)) &&
    Number.isFinite(Number(longitude)) &&
    Math.abs(Number(latitude)) <= 90 &&
    Math.abs(Number(longitude)) <= 180
      ? { latitude: Number(latitude), longitude: Number(longitude) }
      : undefined;
  return (
    <SafeAreaView style={s.page}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.content}>
          <Text style={s.title}>{session ? 'Comunidad' : 'Tu cuenta'}</Text>
          <Text style={s.muted}>Comparte la naturaleza que observas en Valdivia.</Text>
          {loading ? (
            <ActivityIndicator />
          ) : !session ? (
            <>
              <Text style={s.heading}>{register ? 'Crear cuenta' : 'Iniciar sesión'}</Text>
              {register && <Field label="Nombre" value={name} onChange={setName} />}
              <Field label="Correo electrónico" value={email} onChange={setEmail} />
              <Field
                label="Contraseña (mínimo 10 caracteres)"
                value={password}
                onChange={setPassword}
                secure
              />
              <Button
                title={busy ? 'Un momento…' : register ? 'Crear cuenta' : 'Entrar'}
                disabled={busy}
                onPress={() => void authenticate()}
              />
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setRegister(!register);
                  setMessage('');
                }}
              >
                <Text style={s.link}>{register ? 'Ya tengo cuenta' : 'Quiero registrarme'}</Text>
              </Pressable>
              <Text style={s.muted}>
                El catálogo es público. Los avistamientos se revisan antes de publicarse; tu correo
                no se muestra en el catálogo.
              </Text>
            </>
          ) : (
            <>
              <Text style={s.heading}>Hola, {session.user.name}</Text>
              <View style={s.tabs}>
                {(
                  ['mine', 'new', ...(session.user.role === 'admin' ? ['admin'] : [])] as const
                ).map((value) => (
                  <Pressable
                    key={value}
                    style={[s.tab, tab === value && s.active]}
                    accessibilityRole="button"
                    disabled={busy}
                    accessibilityState={{ selected: tab === value }}
                    onPress={() => changeTab(value as typeof tab)}
                  >
                    <Text style={{ color: tab === value ? colors.onAccent : colors.link }}>
                      {value === 'mine' ? 'Mis registros' : value === 'new' ? 'Avistar' : 'Revisar'}
                    </Text>
                  </Pressable>
                ))}
              </View>
              {tab === 'new' ? (
                <>
                  <Text style={s.heading}>Nuevo avistamiento</Text>
                  {savedReport && (
                    <Text style={s.message}>
                      El avistamiento ya está guardado. Falta enviar el archivo adjunto.
                    </Text>
                  )}
                  <View
                    pointerEvents={busy || savedReport ? 'none' : 'auto'}
                    style={{ gap: 14, opacity: savedReport ? 0.6 : 1 }}
                  >
                    <Field label="Especie observada" value={species} onChange={setSpecies} />
                    <Field label="Fecha (AAAA-MM-DD)" value={date} onChange={setDate} />
                    <Field
                      label="Descripción"
                      value={description}
                      onChange={setDescription}
                      multiline
                    />
                    <Text style={s.label}>
                      Toca el mapa o pulsa «Mi ubicación» para ubicar el avistamiento
                    </Text>
                    <View style={{ height: 240, borderRadius: 12, overflow: 'hidden' }}>
                      <Map
                        point={point}
                        onPick={(p) => {
                          setLatitude(p.latitude.toFixed(6));
                          setLongitude(p.longitude.toFixed(6));
                        }}
                      />
                    </View>
                    <Field label="Latitud" value={latitude} onChange={setLatitude} numeric />
                    <Field label="Longitud" value={longitude} onChange={setLongitude} numeric />
                  </View>
                  <AttachmentPicker asset={attachment} onChange={setAttachment} disabled={busy} />
                  <Text style={s.muted}>
                    Envía observaciones propias. Evita publicar ubicaciones sensibles. La ubicación
                    y descripción podrán consultarse durante la revisión.
                  </Text>
                  <Button
                    title={
                      busy
                        ? 'Enviando avistamiento y archivo…'
                        : savedReport && attachment
                          ? 'Reintentar archivo'
                          : savedReport
                            ? 'Finalizar sin archivo'
                            : 'Enviar a revisión'
                    }
                    disabled={busy}
                    onPress={() => void submit()}
                  />
                </>
              ) : (
                <>
                  {reports.isPending ? (
                    <ActivityIndicator />
                  ) : reports.isError ? (
                    <>
                      <Text>No pudimos cargar los avistamientos.</Text>
                      <Button title="Reintentar" onPress={() => void reports.refetch()} />
                    </>
                  ) : (
                    <>
                      {!reports.data.items.length && (
                        <Text style={s.muted}>
                          {tab === 'admin'
                            ? 'No hay avistamientos pendientes.'
                            : 'Todavía no tienes avistamientos en esta página.'}
                        </Text>
                      )}
                      {reports.data.items.map((report) => (
                        <View key={report.id} style={s.card}>
                          <Text style={s.heading}>{report.scientificName}</Text>
                          <Text style={s.badge}>{statusLabels[report.status]}</Text>
                          <Text>{report.description}</Text>
                          <Text style={s.muted}>
                            {report.eventDate} · {report.latitude.toFixed(5)},{' '}
                            {report.longitude.toFixed(5)}
                          </Text>
                          {report.reviewNote && <Text>Revisión: {report.reviewNote}</Text>}
                          <Button
                            title="Fotos y videos"
                            onPress={() => setMediaReport({ report, own: tab === 'mine' })}
                          />
                          {tab === 'admin' && (
                            <Button
                              title="Revisar avistamiento"
                              onPress={() => {
                                setReviewing(report);
                                setNote('');
                              }}
                            />
                          )}
                        </View>
                      ))}
                      <View style={s.tabs}>
                        {offset > 0 && (
                          <Button
                            title="Anterior"
                            onPress={() => setOffset((n) => Math.max(0, n - 50))}
                          />
                        )}
                        {reports.data.hasMore && (
                          <Button title="Siguiente" onPress={() => setOffset((n) => n + 50)} />
                        )}
                      </View>
                      <Button
                        title="Actualizar"
                        disabled={reports.isFetching}
                        onPress={() => void reports.refetch()}
                      />
                    </>
                  )}
                  {reviewing && (
                    <View style={s.card}>
                      <Text style={s.heading}>Revisar: {reviewing.scientificName}</Text>
                      <Field label="Nota de revisión" value={note} onChange={setNote} multiline />
                      <Text style={s.muted}>
                        Aceptar publica el registro como aporte comunitario. No certifica que la
                        especie sea nativa ni constituye validación científica.
                      </Text>
                      <Button
                        title="Aceptar y publicar"
                        disabled={busy}
                        onPress={() => void review('approved')}
                      />
                      <Button
                        title="No aceptar"
                        disabled={busy}
                        onPress={() => void review('rejected')}
                      />
                      <Button
                        title="Cancelar revisión"
                        disabled={busy}
                        onPress={() => setReviewing(null)}
                      />
                    </View>
                  )}
                </>
              )}
              <Pressable
                accessibilityRole="button"
                disabled={busy}
                onPress={() =>
                  Alert.alert('Cerrar sesión', 'Se cerrará tu sesión en este teléfono.', [
                    { text: 'Cancelar', style: 'cancel' },
                    {
                      text: 'Cerrar sesión',
                      onPress: () =>
                        void perform(async () => {
                          await apiRequest('/v1/auth/logout', session.token, 'POST');
                          await save(null);
                          setSavedReport(null);
                          setAttachment(null);
                          setSpecies('');
                          setDescription('');
                          setLatitude('');
                          setLongitude('');
                          setTab('mine');
                        }),
                    },
                  ])
                }
              >
                <Text style={s.link}>Cerrar sesión</Text>
              </Pressable>
              {tab === 'admin' && <MediaGallery moderation />}
            </>
          )}
          {!!message && (
            <Text accessibilityRole="alert" style={s.message}>
              {message}
            </Text>
          )}
        </ScrollView>
        <Modal
          visible={!!mediaReport}
          onRequestClose={() => setMediaReport(null)}
          animationType="slide"
        >
          <SafeAreaView style={s.page}>
            <ScrollView contentContainerStyle={s.content}>
              <Button title="Volver a mis avistamientos" onPress={() => setMediaReport(null)} />
              {mediaReport && (
                <>
                  <Text style={s.heading}>{mediaReport.report.scientificName}</Text>
                  <MediaGallery
                    reportId={mediaReport.report.id}
                    canUpload={mediaReport.own && mediaReport.report.status !== 'rejected'}
                  />
                </>
              )}
            </ScrollView>
          </SafeAreaView>
        </Modal>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
const createStyles = (colors: Colors) =>
  StyleSheet.create({
    page: { flex: 1, backgroundColor: colors.background },
    content: { padding: 22, gap: 14, paddingBottom: 36 },
    title: { fontSize: 30, fontWeight: '800', color: colors.text },
    heading: { fontSize: 18, fontWeight: '700', color: colors.text },
    muted: { fontSize: 13, color: colors.muted, lineHeight: 19 },
    label: { fontSize: 13, fontWeight: '600', color: colors.text },
    input: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 10,
      padding: 12,
      color: colors.text,
      fontSize: 16,
    },
    button: { backgroundColor: colors.accent, padding: 13, borderRadius: 10, alignItems: 'center' },
    buttonText: { color: colors.onAccent, fontWeight: '700' },
    link: { color: colors.link, paddingVertical: 10, fontWeight: '600' },
    message: {
      padding: 14,
      backgroundColor: colors.soft,
      borderRadius: 10,
      color: colors.text,
      lineHeight: 21,
    },
    tabs: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
    tab: { padding: 10, borderRadius: 10, backgroundColor: colors.soft },
    active: { backgroundColor: colors.accent },
    card: { padding: 16, gap: 10, backgroundColor: colors.surface, borderRadius: 14 },
    badge: { color: colors.ochre, fontSize: 12, fontWeight: '700' },
  });
