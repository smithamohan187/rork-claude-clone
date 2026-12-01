import { useState, useCallback, useEffect } from 'react';
import { useRouter } from 'expo-router';
import * as Location from 'expo-location';
import * as ImagePicker from 'expo-image-picker';
import {
  fetchMyBusiness,
  updateMyBusiness,
  completeOnboarding,
  uploadBusinessLogo,
  uploadBusinessCoverPhoto,
  type BusinessFullData,
} from '@/api/services/businessService';

// Matches the 10MB server-side multer limit on business.routes.js's logo/photo upload.
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

// Must match the profile_complete rule in backend business.model.js getDashboardSummary.
export type RequiredProfileField = 'photo' | 'address' | 'city' | 'state' | 'country';
export type ProfileFieldErrors = Partial<Record<RequiredProfileField, string>>;

// Converts a local image URI to a stable display URI immediately after picking.
// On Expo web, ImagePicker returns a blob: URL that gets revoked between renders,
// causing the preview image to disappear. Converting to base64 right away keeps it
// valid for both display and upload. Native file:// URIs are already stable.
// (Duplicated from hooks/useCreateBusiness.ts — not currently exported from there.)
async function toDisplayUri(uri: string): Promise<string> {
  if (!uri.startsWith('blob:') && !uri.startsWith('http')) return uri;
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.onload = () => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(xhr.response);
    };
    xhr.onerror = reject;
    xhr.open('GET', uri);
    xhr.responseType = 'blob';
    xhr.send();
  });
}

// Powers the dashboard checklist's "Complete Profile" step: one consolidated form for everything
// the minimal business signup deferred (business type, description, contact/location details,
// logo/cover photo). Deliberately does not re-collect business name/category (already set at
// signup) or hours — those remain editable from the existing business-profile edit flow.
export function useCompleteBusinessProfile() {
  const router = useRouter();

  const [businessId, setBusinessId] = useState<string | null>(null);
  const [businessName, setBusinessName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [businessType, setBusinessType] = useState<'goodwill' | 'incentivised'>('goodwill');
  const [description, setDescription] = useState('');
  const [phone, setPhone] = useState('');
  const [website, setWebsite] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [country, setCountry] = useState('');

  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [initialPhotoUri, setInitialPhotoUri] = useState<string | null>(null);

  const [inhouseReferral, setInhouseReferral] = useState(false);
  const [inhouseReferralUrl, setInhouseReferralUrl] = useState<string | null>(null);

  const [detecting, setDetecting] = useState(false);
  const [detectError, setDetectError] = useState<string | null>(null);

  const [loadingInitial, setLoadingInitial] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  // Errors appear after the first Save press, then clear as each field is filled in.
  const [showErrors, setShowErrors] = useState(false);

  const missing: ProfileFieldErrors = {};
  if (!photoUri) missing.photo = 'Business photo is required';
  if (!address.trim()) missing.address = 'Address is required';
  if (!city.trim()) missing.city = 'City is required';
  if (!state.trim()) missing.state = 'State is required';
  if (!country.trim()) missing.country = 'Country is required';
  const hasMissing = Object.keys(missing).length > 0;
  const fieldErrors: ProfileFieldErrors = showErrors ? missing : {};

  const detectLocation = useCallback(async () => {
    setDetectError(null);
    setDetecting(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setDetectError('Location permission denied — please enter your address manually');
        return;
      }
      const position = await Location.getCurrentPositionAsync({});
      const [place] = await Location.reverseGeocodeAsync({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      });
      if (!place) {
        setDetectError('Could not determine your location — please enter it manually');
        return;
      }
      const detectedCity = place.city || place.subregion || '';
      const detectedState = place.region || '';
      const detectedCountry = place.country || '';
      if (!detectedCity && !detectedState && !detectedCountry) {
        setDetectError('Could not determine your location — please enter it manually');
        return;
      }
      if (detectedCity) setCity(detectedCity);
      if (detectedState) setState(detectedState);
      if (detectedCountry) setCountry(detectedCountry);
    } catch {
      setDetectError('Location detection is unavailable — please enter it manually');
    } finally {
      setDetecting(false);
    }
  }, []);

  const pickPhoto = useCallback(async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: 'images' as ImagePicker.MediaType,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        if (asset.fileSize && asset.fileSize > MAX_IMAGE_BYTES) {
          setError('Image is too large. Please choose a file under 10MB.');
          return;
        }
        setPhotoUri(await toDisplayUri(asset.uri));
      }
    } catch {
      setError('Unsupported file. Please choose a JPG, PNG, or WebP image.');
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const business: BusinessFullData | null = await fetchMyBusiness();
        if (cancelled || !business) return;
        setBusinessId(business.id);
        setBusinessName(business.name);
        setCategoryId(business.category_id);
        setBusinessType(business.business_type);
        setDescription(business.description ?? '');
        setPhone(business.phone ?? '');
        setWebsite(business.website ?? '');
        setAddress(business.address ?? '');
        setCity(business.city ?? '');
        setState(business.state ?? '');
        setCountry(business.country ?? '');
        const existingPhoto = business.logo_url ?? business.cover_url ?? null;
        setPhotoUri(existingPhoto);
        setInitialPhotoUri(existingPhoto);
        setInhouseReferral(business.inhouse_referral ?? false);
        setInhouseReferralUrl(business.inhouse_referral_url ?? null);

        // Only fill in via GPS if the owner hasn't already saved a location — never clobber it.
        if (!business.city && !business.state && !business.country) {
          detectLocation();
        }
      } catch (err) {
        if (__DEV__) console.error('[useCompleteBusinessProfile] load error:', err);
      } finally {
        if (!cancelled) setLoadingInitial(false);
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSave = useCallback(async () => {
    if (saving || !businessId) return;
    setShowErrors(true);
    if (hasMissing) {
      setError(null);
      return;
    }
    if (inhouseReferral && !inhouseReferralUrl?.trim()) {
      setError('Enter your in-house referral website URL, or turn the toggle off.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await updateMyBusiness({
        business_name: businessName,
        category_id: categoryId,
        business_type: businessType,
        description: description.trim() || undefined,
        phone: phone.trim() || undefined,
        website: website.trim() || undefined,
        address: address.trim() || undefined,
        city: city.trim() || undefined,
        state: state.trim() || undefined,
        country: country.trim() || undefined,
        inhouse_referral: inhouseReferral,
        inhouse_referral_url: inhouseReferral ? (inhouseReferralUrl ?? undefined) : undefined,
      });
      if (photoUri && photoUri !== initialPhotoUri) {
        await uploadBusinessLogo(businessId, photoUri);
        await uploadBusinessCoverPhoto(businessId, photoUri);
      }
      await completeOnboarding(businessId);
      setSaved(true);
      router.back();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to save your profile. Please try again.';
      setError(msg);
    } finally {
      setSaving(false);
    }
  }, [
    saving, businessId, businessName, categoryId, businessType,
    description, phone, website, address, city, state, country, router,
    photoUri, initialPhotoUri, inhouseReferral, inhouseReferralUrl, hasMissing,
  ]);

  return {
    businessType, setBusinessType,
    description, setDescription,
    phone, setPhone,
    website, setWebsite,
    address, setAddress,
    city, setCity,
    state, setState,
    country, setCountry,
    detecting, detectError, detectLocation,

    photoUri, pickPhoto,

    inhouseReferral, setInhouseReferral,
    inhouseReferralUrl, setInhouseReferralUrl,

    loadingInitial, saving, saved, fieldErrors,
    error: showErrors && hasMissing ? 'Please fill in the required fields marked *.' : error,
    handleSave,
  };
}
