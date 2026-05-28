const express = require('express');
const router = express.Router();
const crypto = require('node:crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Guardian = require('../models/Guardian');
const { authenticate } = require('../middleware/auth');
const { logActivity } = require('../utils/logger');
const { sendPasswordResetEmail, sendParentInvitationEmail } = require('../utils/email');

/**
 * Valide le mot de passe selon les critères de sécurité
 */
function validatePassword(password) {
    if (!password || password.length < 8) return { valid: false, message: 'Le mot de passe doit contenir au moins 8 caractères' };
    if (!/[A-Z]/.test(password)) return { valid: false, message: 'Le mot de passe doit contenir au moins une majuscule (A–Z)' };
    if (!/[a-z]/.test(password)) return { valid: false, message: 'Le mot de passe doit contenir au moins une minuscule (a–z)' };
    if (!/[0-9]/.test(password)) return { valid: false, message: 'Le mot de passe doit contenir au moins un chiffre (0–9)' };
    if (!/[!@#$%&*()[\]{};:'",.<>?\\\/\-_+=`~]/.test(password)) return { valid: false, message: 'Le mot de passe doit contenir au moins un caractère spécial (! @ # $ % & * …)' };
    return { valid: true };
}

// ─── INSCRIPTION ────────────────────────────────────────────────────────────────
router.post('/register', async (req, res) => {
    try {
        console.log('Received register formData:', req.body);
        const {
            email, password, password_confirm, first_name, last_name, gender, date_of_birth, phone,
            smoker, halal, alcohol, marriage_intention, marital_status, has_children,
            guardian_email, guardian_phone, guardian_name, guardian_relationship, gdpr_consent, cgu_accepted
        } = req.body;

        // Champs obligatoires
        if (!email || !password || !password_confirm || !first_name || !gender || !date_of_birth) {
            return res.status(400).json({ message: 'Champs obligatoires manquants' });
        }
        if (password !== password_confirm) return res.status(400).json({ message: 'Le mot de passe et la confirmation ne correspondent pas' });

        const passwordValidation = validatePassword(password);
        if (!passwordValidation.valid) return res.status(400).json({ message: passwordValidation.message });

        // Vérification âge
        const birthDate = new Date(date_of_birth);
        const today = new Date();
        let age = today.getFullYear() - birthDate.getFullYear();
        const monthDiff = today.getMonth() - birthDate.getMonth();
        if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) age--;
        if (age < 18) return res.status(400).json({ message: 'Vous devez avoir au moins 18 ans pour vous inscrire' });

        // Coordonnées tuteur — obligatoires uniquement pour les femmes et autres
        const requiresGuardian = gender !== 'male';
        if (requiresGuardian && (!guardian_email || !guardian_name || !guardian_relationship)) {
            return res.status(400).json({ message: 'Les coordonnées du tuteur sont obligatoires' });
        }
        if (!gdpr_consent) return res.status(400).json({ message: 'Le consentement RGPD est obligatoire' });
        if (!cgu_accepted) return res.status(400).json({ message: 'L\'acceptation des CGU est obligatoire' });

        // Email déjà utilisé
        const existingUser = await User.findOne({ email: email.toLowerCase() });
        if (existingUser) return res.status(400).json({ message: 'Cet email est déjà utilisé' });

        // Hash mot de passe
        const passwordHash = await bcrypt.hash(password, 10);

        // Création utilisateur
        const user = await User.create({
            email: email.toLowerCase(),
            password_hash: passwordHash,
            first_name,
            last_name: last_name || '',
            gender,
            date_of_birth,
            phone: phone || undefined,
            smoker: smoker === 'yes' || smoker === true,
            halal: halal === 'yes' || halal === true,
            alcohol: alcohol === 'yes' || alcohol === true,
            marriage_intention: marriage_intention || undefined,
            marital_status: marital_status || undefined,
            has_children: has_children === 'yes' || has_children === true,
            gdpr_consent,
            gdpr_consent_date: new Date(),
            cgu_accepted,
            cgu_accepted_date: new Date()
        });
        console.log('User created:', user._id.toString(), user.email);

        // Création du tuteur et envoi email — uniquement pour les femmes/autres
        let invitationLink = null;
        let emailResult = null;
        if (requiresGuardian) {
            const invitationToken = crypto.randomBytes(32).toString('hex');
            const invitationExpiresAt = new Date();
            invitationExpiresAt.setDate(invitationExpiresAt.getDate() + 7);

            const guardian = await Guardian.create({
                user_id: user._id,
                guardian_email: guardian_email.toLowerCase(),
                guardian_phone: guardian_phone || '',
                guardian_name,
                guardian_relationship,
                status: 'invited',
                invitation_token: invitationToken,
                invitation_expires_at: invitationExpiresAt
            });
            console.log('Guardian created:', guardian._id.toString(), guardian.guardian_email);

            invitationLink = `${process.env.CLIENT_URL || 'http://localhost:3000'}/register-parent?token=${invitationToken}`;
            const childName = last_name ? `${first_name} ${last_name}` : first_name;
            emailResult = await sendParentInvitationEmail(guardian_email, guardian_name, childName, invitationLink);

            if (!emailResult || !emailResult.success) {
                console.warn('⚠️ Email d\'invitation parent non envoyé. Lien à partager au parent :', invitationLink);
            }
        }

        // Log activité
        await logActivity(user._id.toString(), 'user_registered', 'user', user._id.toString(), req);

        // JWT
        const jwtSecret = process.env.JWT_SECRET;
        if (!jwtSecret) {
            console.error('JWT_SECRET is not configured. Please set JWT_SECRET in .env');
            return res.status(500).json({ message: 'Configuration serveur incorrecte : JWT_SECRET manquant' });
        }
        const token = jwt.sign(
            { userId: user._id.toString(), email: user.email, role: user.role },
            jwtSecret,
            { expiresIn: process.env.JWT_EXPIRES_IN || '1h' }
        );

        return res.status(201).json({
            message: 'Inscription réussie',
            token,
            user: {
                id: user._id.toString(),
                email: user.email,
                first_name: user.first_name,
                last_name: user.last_name,
                role: user.role,
                gender: user.gender,
                is_verified: user.is_verified || false,
                profile_picture_url: user.profile_picture_url || null
            },
            invitation_link: invitationLink,
            invitation_email_sent: !!emailResult?.success
        });

    } catch (error) {
        console.error('Registration error:', error);
        return res.status(500).json({
            message: error.message || 'Erreur lors de l\'inscription',
            ...(process.env.NODE_ENV !== 'production' ? { stack: error.stack } : {})
        });
    }
});

// ─── CONNEXION ────────────────────────────────────────────────────────────────
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) return res.status(400).json({ message: 'Email et mot de passe requis' });

        const user = await User.findOne({ email: email.toLowerCase() });
        if (!user || !user.is_active) return res.status(401).json({ message: 'Email ou mot de passe incorrect / compte désactivé' });

        const isValidPassword = await bcrypt.compare(password, user.password_hash);
        if (!isValidPassword) return res.status(401).json({ message: 'Email ou mot de passe incorrect' });

        user.last_login = new Date();
        await user.save();

        await logActivity(user._id.toString(), 'user_logged_in', 'user', user._id.toString(), req);

        const jwtSecret = process.env.JWT_SECRET;
        if (!jwtSecret) {
            console.error('JWT_SECRET is not configured. Please set JWT_SECRET in .env');
            return res.status(500).json({ message: 'Configuration serveur incorrecte : JWT_SECRET manquant' });
        }
        const token = jwt.sign(
            { userId: user._id.toString(), email: user.email, role: user.role },
            jwtSecret,
            { expiresIn: process.env.JWT_EXPIRES_IN || '1h' }
        );

        return res.json({
            message: 'Connexion réussie',
            token,
            user: { id: user._id.toString(), email: user.email, role: user.role, first_name: user.first_name, last_name: user.last_name, profile_picture_url: user.profile_picture_url, gender: user.gender, is_verified: user.is_verified || false }
        });

    } catch (error) {
        console.error('Login error:', error);
        return res.status(500).json({ message: 'Erreur lors de la connexion' });
    }
});

// ─── MOT DE PASSE OUBLIÉ ────────────────────────────────────────────────────────
router.post('/forgot-password', async (req, res) => {
    try {
        const { email } = req.body;
        if (!email) return res.status(400).json({ message: 'Email requis' });

        const successMessage = 'Si un compte existe avec cet email, vous recevrez un lien pour réinitialiser votre mot de passe.';
        const user = await User.findOne({ email: email.toLowerCase() });
        if (!user || !user.is_active) return res.json({ message: successMessage });

        const resetToken = crypto.randomBytes(32).toString('hex');
        const hashedToken = crypto.createHash('sha256').update(resetToken).digest('hex');

        user.password_reset_token = hashedToken;
        user.password_reset_expires = new Date(Date.now() + 60 * 60 * 1000);
        await user.save();

        const clientUrl = process.env.CLIENT_URL || 'http://localhost:3000';
        const resetUrl = `${clientUrl}/reset-password/${resetToken}`;
        const isProd = process.env.NODE_ENV === 'production';

        // Tentative d'envoi email
        const emailResult = await sendPasswordResetEmail(user.email, resetToken, user.first_name);

        if (!emailResult.success) {
            console.error('Email sending failed:', emailResult.error);

            // En production : erreur visible
            if (isProd) {
                user.password_reset_token = undefined;
                user.password_reset_expires = undefined;
                await user.save();
                return res.status(500).json({ message: 'Erreur lors de l\'envoi de l\'email. Veuillez réessayer.' });
            }

            // En développement : retourner le lien directement même si l'email échoue
            console.log('🔑 [DEV] Lien de réinitialisation (email non envoyé):', resetUrl);
            return res.json({
                message: successMessage,
                devMode: true,
                resetUrl,
                previewUrl: null,
                devNote: 'Email non envoyé (SMTP non configuré). Utilisez le lien ci-dessous.'
            });
        }

        const response = { message: successMessage };
        if (emailResult.previewUrl) {
            response.previewUrl = emailResult.previewUrl;
            response.devMode = true;
        }
        return res.json(response);

    } catch (error) {
        console.error('Forgot password error:', error);
        return res.status(500).json({ message: 'Erreur lors de la demande de réinitialisation' });
    }
});

// ─── RÉINITIALISATION MOT DE PASSE ─────────────────────────────────────────────
router.post('/reset-password/:token', async (req, res) => {
    try {
        const { token } = req.params;
        const { password } = req.body;
        if (!token || !password) return res.status(400).json({ message: 'Token et mot de passe requis' });

        const passwordValidation = validatePassword(password);
        if (!passwordValidation.valid) return res.status(400).json({ message: passwordValidation.message });

        const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
        const user = await User.findOne({ password_reset_token: hashedToken, password_reset_expires: { $gt: new Date() } });
        if (!user) return res.status(400).json({ message: 'Lien invalide ou expiré' });

        user.password_hash = await bcrypt.hash(password, 10);
        user.password_reset_token = undefined;
        user.password_reset_expires = undefined;
        await user.save();

        await logActivity(user._id.toString(), 'password_reset', 'user', user._id.toString(), req);

        return res.json({ message: 'Mot de passe réinitialisé avec succès' });

    } catch (error) {
        console.error('Reset password error:', error);
        return res.status(500).json({ message: 'Erreur lors de la réinitialisation du mot de passe' });
    }
});

// ─── INVITATION TUTEUR ──────────────────────────────────────────────────────────
router.get('/invitation/:token', async (req, res) => {
    try {
        const { token } = req.params;
        if (!token) return res.status(400).json({ message: 'Token requis' });

        const guardian = await Guardian.findOne({ invitation_token: token, invitation_expires_at: { $gt: new Date() }, status: 'invited' })
            .populate('user_id', 'first_name last_name');

        if (!guardian) return res.status(400).json({ valid: false, message: 'Lien invalide ou expiré.' });

        const child = guardian.user_id;
        return res.json({
            valid: true,
            guardian_email: guardian.guardian_email,
            guardian_name: guardian.guardian_name,
            child_name: child ? `${child.first_name} ${child.last_name}`.trim() : 'Votre enfant'
        });

    } catch (error) {
        console.error('Invitation check error:', error);
        return res.status(500).json({ message: 'Erreur serveur' });
    }
});

// ─── INSCRIPTION TUTEUR ─────────────────────────────────────────────────────────
router.post('/register-parent', async (req, res) => {
    try {
        const { token, email, password, gdpr_consent, parental_consent } = req.body;
        if (!token || !email || !password) return res.status(400).json({ message: 'Token, email et mot de passe requis' });
        if (!gdpr_consent) return res.status(400).json({ message: 'L\'acceptation des CGU est obligatoire' });
        if (!parental_consent) return res.status(400).json({ message: 'Le consentement parental est obligatoire' });

        const passwordValidation = validatePassword(password);
        if (!passwordValidation.valid) return res.status(400).json({ message: passwordValidation.message });

        const guardian = await Guardian.findOne({ invitation_token: token, invitation_expires_at: { $gt: new Date() }, status: 'invited' }).populate('user_id', 'first_name last_name');
        if (!guardian) return res.status(400).json({ message: 'Lien invalide ou expiré.' });

        if (guardian.guardian_email.toLowerCase() !== email.toLowerCase().trim()) {
            return res.status(400).json({ message: 'L\'email doit être celui qui a reçu l\'invitation.' });
        }

        if (await User.findOne({ email: email.toLowerCase() })) {
            return res.status(400).json({ message: 'Un compte existe déjà avec cet email.' });
        }

        const nameParts = (guardian.guardian_name || '').trim().split(/\s+/);
        const first_name = nameParts[0] || 'Parent';
        const last_name = nameParts.length > 1 ? nameParts.slice(1).join(' ') : 'Parent';

        const passwordHash = await bcrypt.hash(password, 10);
        const parentUser = await User.create({
            email: email.toLowerCase(),
            password_hash: passwordHash,
            first_name,
            last_name,
            gender: 'other',
            date_of_birth: new Date('1980-01-01'),
            role: 'guardian',
            gdpr_consent: true,
            gdpr_consent_date: new Date(),
            parental_consent: true,
            parental_consent_date: new Date()
        });

        guardian.guardian_user_id = parentUser._id;
        guardian.status = 'active';
        guardian.invitation_token = undefined;
        guardian.invitation_expires_at = undefined;
        await guardian.save();

        await logActivity(parentUser._id.toString(), 'guardian_registered', 'user', guardian.user_id.toString(), req);

        const jwtToken = jwt.sign(
            { userId: parentUser._id.toString(), email: parentUser.email, role: parentUser.role },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN || '1h' }
        );

        return res.status(201).json({
            message: 'Compte parent créé avec succès',
            token: jwtToken,
            user: {
                id: parentUser._id.toString(),
                email: parentUser.email,
                first_name: parentUser.first_name,
                last_name: parentUser.last_name,
                role: parentUser.role
            }
        });

    } catch (error) {
        console.error('Register parent error:', error);
        return res.status(500).json({ message: 'Erreur lors de la création du compte parent' });
    }
});

// ─── PROFIL UTILISATEUR CONNECTÉ ───────────────────────────────────────────────
router.get('/me', authenticate, async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select('-password_hash');
        if (!user) return res.status(404).json({ message: 'Utilisateur non trouvé' });

        return res.json({ user });
    } catch (error) {
        console.error('Get user error:', error);
        return res.status(500).json({ message: 'Erreur lors de la récupération du profil' });
    }
});

// ─── VÉRIFICATION DE SESSION ───────────────────────────────────────────────────
router.get('/check-session', authenticate, async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select('email role is_active first_name last_name profile_picture_url');
        if (!user) return res.status(404).json({ valid: false, message: 'Utilisateur non trouvé' });
        if (!user.is_active) return res.status(403).json({ valid: false, message: 'Compte désactivé' });

        return res.json({ valid: true, message: 'Session active', user: { id: user._id.toString(), email: user.email, role: user.role, first_name: user.first_name, last_name: user.last_name, profile_picture_url: user.profile_picture_url } });
    } catch (error) {
        console.error('Check session error:', error);
        return res.status(500).json({ valid: false, message: 'Erreur lors de la vérification de la session' });
    }
});

module.exports = router;