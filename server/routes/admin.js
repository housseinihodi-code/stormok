const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Match = require('../models/Match');
const Matchmaking = require('../models/Matchmaking');
const Notification = require('../models/Notification');
const Payment = require('../models/Payment');
const Subscription = require('../models/Subscription');
const Guardian = require('../models/Guardian');
const GroupChat = require('../models/GroupChat');
const { authenticate, requireAdmin, requireSuperAdmin } = require('../middleware/auth');
const { logActivity } = require('../utils/logger');

function validateAdminPassword(password) {
    if (!password || password.length < 8) return { valid: false, message: 'Au moins 8 caractères' };
    if (!/[A-Z]/.test(password)) return { valid: false, message: 'Au moins une majuscule' };
    if (!/[a-z]/.test(password)) return { valid: false, message: 'Au moins une minuscule' };
    if (!/[0-9]/.test(password)) return { valid: false, message: 'Au moins un chiffre' };
    if (!/[!@#$%&*()[\]{};:'",.<>?\\\-_+=`~]/.test(password)) return { valid: false, message: 'Au moins un caractère spécial' };
    return { valid: true };
}

// Middleware pour toutes les routes admin
router.use(authenticate);
router.use(requireAdmin);

// ─── GESTION DES ADMINISTRATEURS ────────────────────────────────────────────────

// Bootstrap : promouvoir l'admin connecté en super admin (uniquement si aucun super admin n'existe)
router.post('/bootstrap-super-admin', async (req, res) => {
    try {
        const existingSuperAdmin = await User.findOne({ role: 'admin', is_super_admin: true });
        if (existingSuperAdmin) {
            return res.status(403).json({ message: 'Un super administrateur existe déjà. Bootstrap désactivé.' });
        }
        await User.findByIdAndUpdate(req.user.id, { is_super_admin: true });
        res.json({ message: 'Vous êtes maintenant super administrateur.' });
    } catch (error) {
        console.error('Bootstrap super admin error:', error);
        res.status(500).json({ message: 'Erreur lors du bootstrap' });
    }
});

// Lister tous les administrateurs (superAdmin uniquement)
router.get('/admins', requireSuperAdmin, async (req, res) => {
    try {
        const admins = await User.find({ role: 'admin' })
            .select('first_name last_name email is_active is_super_admin createdAt')
            .sort({ createdAt: -1 });
        res.json({ admins });
    } catch (error) {
        console.error('Get admins error:', error);
        res.status(500).json({ message: 'Erreur lors de la récupération des administrateurs' });
    }
});

// Créer un administrateur (superAdmin uniquement)
router.post('/admins', requireSuperAdmin, async (req, res) => {
    try {
        const { first_name, last_name, email, password, password_confirm, is_active, is_super_admin } = req.body;

        if (!first_name || !email || !password || !password_confirm) {
            return res.status(400).json({ message: 'Champs obligatoires manquants' });
        }
        if (password !== password_confirm) {
            return res.status(400).json({ message: 'Les mots de passe ne correspondent pas' });
        }
        const pwCheck = validateAdminPassword(password);
        if (!pwCheck.valid) {
            return res.status(400).json({ message: pwCheck.message });
        }

        const exists = await User.findOne({ email: email.toLowerCase().trim() });
        if (exists) {
            return res.status(409).json({ message: 'Cet email est déjà utilisé' });
        }

        const password_hash = await bcrypt.hash(password, 12);

        const admin = await User.create({
            first_name,
            last_name: last_name || '',
            email: email.toLowerCase().trim(),
            password_hash,
            gender: 'other',
            date_of_birth: new Date('1990-01-01'),
            role: 'admin',
            is_active: is_active !== false,
            is_super_admin: is_super_admin === true,
            is_verified: true,
            gdpr_consent: true,
            gdpr_consent_date: new Date(),
        });

        await logActivity(req.user.id, 'admin_created', 'user', admin._id.toString(), req);

        res.status(201).json({
            message: 'Administrateur créé avec succès',
            admin: {
                id: admin._id,
                first_name: admin.first_name,
                last_name: admin.last_name,
                email: admin.email,
                is_active: admin.is_active,
            }
        });
    } catch (error) {
        console.error('Create admin error:', error);
        res.status(500).json({ message: 'Erreur lors de la création' });
    }
});

// Activer / désactiver un administrateur (superAdmin uniquement)
router.post('/admins/:id/toggle-active', requireSuperAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        if (id === req.user.id) {
            return res.status(400).json({ message: 'Vous ne pouvez pas désactiver votre propre compte' });
        }
        const admin = await User.findOne({ _id: id, role: 'admin' });
        if (!admin) {
            return res.status(404).json({ message: 'Administrateur non trouvé' });
        }
        admin.is_active = !admin.is_active;
        await admin.save();
        await logActivity(req.user.id, `admin_${admin.is_active ? 'activated' : 'deactivated'}`, 'user', id, req);
        res.json({ message: `Administrateur ${admin.is_active ? 'activé' : 'désactivé'}`, is_active: admin.is_active });
    } catch (error) {
        console.error('Toggle admin error:', error);
        res.status(500).json({ message: 'Erreur lors de la mise à jour' });
    }
});

// Obtenir toutes les demandes de mise en relation en attente
router.get('/matchmaking/pending', async (req, res) => {
    try {
        const requests = await Matchmaking.find({ status: 'pending' })
            .populate('requester_id', 'first_name last_name email profile_picture_url phone bio')
            .populate('target_id', 'first_name last_name email profile_picture_url phone bio')
            .sort({ createdAt: -1 });

        // Ajouter les informations des guardians pour chaque requête
        const requestsWithGuardians = await Promise.all(requests.map(async (request) => {
            const targetId = request.target_id._id || request.target_id;
            const guardian = await Guardian.findOne({ user_id: targetId });
            return {
                ...request.toObject(),
                guardian: guardian ? {
                    guardian_name: guardian.guardian_name,
                    guardian_email: guardian.guardian_email,
                    guardian_phone: guardian.guardian_phone
                } : null
            };
        }));

        res.json({ requests: requestsWithGuardians });
    } catch (error) {
        console.error('Get pending matchmaking error:', error);
        res.status(500).json({ message: 'Erreur lors de la récupération' });
    }
});

// Obtenir toutes les demandes (tous statuts)
router.get('/matchmaking/all', async (req, res) => {
    try {
        const { status, limit = 50, offset = 0 } = req.query;

        const query = {};
        if (status) {
            query.status = status;
        }

        const requests = await Matchmaking.find(query)
            .populate('requester_id', 'first_name last_name email')
            .populate('target_id', 'first_name last_name email')
            .sort({ createdAt: -1 })
            .limit(parseInt(limit))
            .skip(parseInt(offset));

        res.json({ requests });
    } catch (error) {
        console.error('Get all matchmaking error:', error);
        res.status(500).json({ message: 'Erreur lors de la récupération' });
    }
});

// Obtenir les profils en attente de vérification d'identité
router.get('/users/pending-verification', async (req, res) => {
    try {
        const users = await User.find({
            id_verification_status: 'pending',
            id_document_url: { $ne: null }
        })
        .select('email first_name last_name id_verification_status id_document_url createdAt profile_picture_url')
        .sort({ createdAt: -1 });

        res.json({ users });
    } catch (error) {
        console.error('Get pending verification error:', error);
        res.status(500).json({ message: 'Erreur lors de la récupération' });
    }
});

// Obtenir les profils non encore validés (is_verified === false)
router.get('/users/pending-profile-validation', async (req, res) => {
    try {
        const users = await User.find({
            is_verified: false,
            role: 'user'
        })
        .select('email first_name last_name is_verified profile_validation_status createdAt profile_picture_url bio city country profession education')
        .sort({ createdAt: -1 });

        res.json({ users });
    } catch (error) {
        console.error('Get pending profile validation error:', error);
        res.status(500).json({ message: 'Erreur lors de la récupération' });
    }
});

// Valider un profil utilisateur (vérification d'identité)
router.post('/users/:id/verify', async (req, res) => {
    try {
        const { id } = req.params;

        const user = await User.findByIdAndUpdate(
            id,
            {
                id_verification_status: 'verified',
                is_verified: true
            },
            { new: true }
        );

        if (!user) {
            return res.status(404).json({ message: 'Utilisateur non trouvé' });
        }

        await logActivity(req.user.id, 'user_verified', 'user', id, req);

        res.json({ message: 'Profil vérifié avec succès' });
    } catch (error) {
        console.error('Verify user error:', error);
        res.status(500).json({ message: 'Erreur lors de la vérification' });
    }
});

// Valider le profil d'un utilisateur (validation du profil pour le matching)
router.post('/users/:id/validate-profile', async (req, res) => {
    try {
        const { id } = req.params;
        const { notes } = req.body;

        const user = await User.findById(id);
        if (!user) {
            return res.status(404).json({ message: 'Utilisateur non trouvé' });
        }

        user.is_verified = true;
        user.profile_validation_status = 'approved';
        user.profile_validated_at = new Date();
        user.profile_validated_by = req.user.id;
        await user.save();

        // Notifier l'utilisateur que son profil est validé et qu'il peut maintenant matcher
        await Notification.create({
            user_id: id,
            type: 'profile_approved',
            title: 'Profil validé !',
            message: 'Votre profil a été validé par l\'administrateur. Vous pouvez maintenant liker d\'autres profils et créer des matches.'
        });

        await logActivity(req.user.id, 'profile_validated', 'user', id, req);

        res.json({ message: 'Profil validé avec succès' });
    } catch (error) {
        console.error('Validate profile error:', error);
        res.status(500).json({ message: 'Erreur lors de la validation' });
    }
});

// Rejeter le profil d'un utilisateur
router.post('/users/:id/reject-profile', async (req, res) => {
    try {
        const { id } = req.params;
        const { reason } = req.body;

        const user = await User.findByIdAndUpdate(
            id,
            {
                is_verified: false,
                profile_validation_status: 'rejected',
                profile_validated_at: new Date(),
                profile_validated_by: req.user.id
            },
            { new: true }
        );

        if (!user) {
            return res.status(404).json({ message: 'Utilisateur non trouvé' });
        }

        // Notifier l'utilisateur
        await Notification.create({
            user_id: id,
            type: 'profile_rejected',
            title: 'Profil rejeté',
            message: `Votre profil a été rejeté. Raison: ${reason || 'Non spécifiée'}. Veuillez contacter le support pour plus d'informations.`
        });

        await logActivity(req.user.id, 'profile_rejected', 'user', id, req);

        res.json({ message: 'Profil rejeté' });
    } catch (error) {
        console.error('Reject profile error:', error);
        res.status(500).json({ message: 'Erreur lors du rejet' });
    }
});

// Rejeter un profil utilisateur
router.post('/users/:id/reject-verification', async (req, res) => {
    try {
        const { id } = req.params;
        const { reason } = req.body;

        const user = await User.findByIdAndUpdate(
            id,
            { id_verification_status: 'rejected' },
            { new: true }
        );

        if (!user) {
            return res.status(404).json({ message: 'Utilisateur non trouvé' });
        }

        // Créer une notification pour l'utilisateur
        await Notification.create({
            user_id: id,
            type: 'verification_rejected',
            title: 'Vérification rejetée',
            message: `Votre pièce d'identité a été rejetée. Raison: ${reason || 'Non spécifiée'}`
        });

        await logActivity(req.user.id, 'user_verification_rejected', 'user', id, req);

        res.json({ message: 'Vérification rejetée' });
    } catch (error) {
        console.error('Reject verification error:', error);
        res.status(500).json({ message: 'Erreur lors du rejet' });
    }
});

// Obtenir les statistiques
router.get('/statistics', async (req, res) => {
    try {
        const stats = {};

        // Total utilisateurs
        stats.totalUsers = await User.countDocuments({ role: 'user' });

        // Utilisateurs actifs
        stats.activeUsers = await User.countDocuments({ is_active: true, role: 'user' });

        // Utilisateurs vérifiés
        stats.verifiedUsers = await User.countDocuments({ is_verified: true });

        // Profils non encore validés (is_verified === false)
        stats.pendingProfileValidations = await User.countDocuments({ 
            is_verified: false, 
            role: 'user' 
        });

        // Demandes de match en attente de like réciproque
        stats.pendingReciprocalLikes = await Match.countDocuments({ 
            status: 'pending_reciprocal_like' 
        });
        
        // Demandes de match en attente de validation admin (like réciproque fait)
        stats.pendingMatchValidations = await Match.countDocuments({ 
            status: 'pending_admin_validation' 
        });

        // Matches validés
        stats.validatedMatches = await Match.countDocuments({ 
            status: 'validated' 
        });

        // Demandes en attente (Matchmaking)
        stats.pendingMatches = await Matchmaking.countDocuments({ status: 'pending' });

        // Demandes validées (Matchmaking)
        stats.validatedMatchmaking = await Matchmaking.countDocuments({ status: 'validated_by_admin' });

        // Revenus totaux
        const revenueResult = await Payment.aggregate([
            { $match: { status: 'succeeded' } },
            { $group: { _id: null, total: { $sum: '$amount' } } }
        ]);
        stats.totalRevenue = revenueResult.length > 0 ? revenueResult[0].total : 0;

        // Abonnements actifs
        stats.activeSubscriptions = await Subscription.countDocuments({ status: 'active' });

        res.json({ statistics: stats });
    } catch (error) {
        console.error('Get statistics error:', error);
        res.status(500).json({ message: 'Erreur lors de la récupération des statistiques' });
    }
});

// Obtenir tous les utilisateurs
router.get('/users', async (req, res) => {
    try {
        const { limit = 50, offset = 0, search } = req.query;

        const query = { role: 'user' };
        if (search) {
            query.$or = [
                { email: { $regex: search, $options: 'i' } },
                { first_name: { $regex: search, $options: 'i' } },
                { last_name: { $regex: search, $options: 'i' } }
            ];
        }

        const users = await User.find(query)
            .select('email first_name last_name gender createdAt is_active is_verified subscription_status id_verification_status profile_validation_status is_featured featured_at')
            .sort({ createdAt: -1 })
            .limit(parseInt(limit))
            .skip(parseInt(offset));

        res.json({ users });
    } catch (error) {
        console.error('Get users error:', error);
        res.status(500).json({ message: 'Erreur lors de la récupération' });
    }
});

// Désactiver/Activer un utilisateur
router.post('/users/:id/toggle-active', async (req, res) => {
    try {
        const { id } = req.params;

        const user = await User.findById(id);
        if (!user) {
            return res.status(404).json({ message: 'Utilisateur non trouvé' });
        }

        user.is_active = !user.is_active;
        await user.save();

        await logActivity(req.user.id, `user_${user.is_active ? 'activated' : 'deactivated'}`, 'user', id, req);

        res.json({ 
            message: `Utilisateur ${user.is_active ? 'activé' : 'désactivé'}`,
            user: {
                id: user._id.toString(),
                is_active: user.is_active
            }
        });
    } catch (error) {
        console.error('Toggle user active error:', error);
        res.status(500).json({ message: 'Erreur lors de la mise à jour' });
    }
});

// Mettre / retirer un profil "À la une"
router.post('/users/:id/toggle-featured', async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        if (!user) return res.status(404).json({ message: 'Utilisateur non trouvé' });

        user.is_featured = !user.is_featured;
        user.featured_at = user.is_featured ? new Date() : null;
        await user.save();

        await logActivity(req.user.id, `user_${user.is_featured ? 'featured' : 'unfeatured'}`, 'user', req.params.id, req);

        res.json({
            message: user.is_featured ? 'Profil mis à la une' : 'Profil retiré de la une',
            is_featured: user.is_featured
        });
    } catch (error) {
        console.error('Toggle featured error:', error);
        res.status(500).json({ message: 'Erreur lors de la mise à jour' });
    }
});

// Obtenir toutes les demandes de match en attente de validation admin (like réciproque déjà fait)
router.get('/matches/pending', async (req, res) => {
    try {
        // Seulement les matches où les deux se sont likés : en attente de validation admin
        const matches = await Match.find({
            status: 'pending_admin_validation'
        })
        .populate('user1', 'first_name last_name email profile_picture_url bio city country')
        .populate('user2', 'first_name last_name email profile_picture_url bio city country')
        .sort({ createdAt: -1 });

        res.json({ matches });
    } catch (error) {
        console.error('Get pending matches error:', error);
        res.status(500).json({ message: 'Erreur lors de la récupération' });
    }
});

// Valider une demande de match
router.post('/matches/:id/validate', async (req, res) => {
    try {
        const { id } = req.params;
        const { notes } = req.body;

        const match = await Match.findById(id);
        if (!match) {
            return res.status(404).json({ message: 'Match non trouvé' });
        }

        if (match.status !== 'pending_admin_validation') {
            return res.status(400).json({ message: 'Ce match a déjà été traité' });
        }

        // Valider le match - ONLY admin can do this
        match.status = 'validated';
        match.validated_at = new Date();
        match.validated_by = req.user.id;
        match.is_active = true;
        if (notes) {
            match.validation_notes = notes;
        }

        // Créer la conversation de groupe supervisée : 2 enfants + tous les parents (statut ACTIF)
        const guardians = await Guardian.find({
            user_id: { $in: [match.user1, match.user2] },
            status: 'active',
            guardian_user_id: { $exists: true, $ne: null }
        }).select('guardian_user_id');
        const parentIds = guardians.map((g) => g.guardian_user_id).filter(Boolean);
        const participantIds = [
            match.user1,
            match.user2,
            ...parentIds
        ];
        const groupChat = await GroupChat.create({
            match_id: match._id,
            participant_ids: participantIds,
            is_active: true
        });
        match.group_chat_id = groupChat._id;
        await match.save();

        // Récupérer les infos des utilisateurs pour les notifications
        const user1 = await User.findById(match.user1).select('first_name last_name');
        const user2 = await User.findById(match.user2).select('first_name last_name');

        // Notifier les deux utilisateurs : l'admin a validé le match, ils peuvent communiquer
        await Notification.create({
            user_id: match.user1,
            type: 'match_approved',
            title: 'Match validé !',
            message: `L'admin a validé votre match avec ${user2.first_name} ${user2.last_name}. Vous pouvez maintenant communiquer.`
        });

        await Notification.create({
            user_id: match.user2,
            type: 'match_approved',
            title: 'Match validé !',
            message: `L'admin a validé votre match avec ${user1.first_name} ${user1.last_name}. Vous pouvez maintenant communiquer.`
        });

        await logActivity(req.user.id, 'match_validated', 'match', id, req);

        res.json({ message: 'Match validé avec succès' });
    } catch (error) {
        console.error('Validate match error:', error);
        res.status(500).json({ message: 'Erreur lors de la validation' });
    }
});

// Rejeter une demande de match
router.post('/matches/:id/reject', async (req, res) => {
    try {
        const { id } = req.params;
        const { reason } = req.body;

        const match = await Match.findById(id);
        if (!match) {
            return res.status(404).json({ message: 'Match non trouvé' });
        }

        if (match.status !== 'pending_admin_validation') {
            return res.status(400).json({ message: 'Ce match a déjà été traité' });
        }

        // Rejeter le match - ONLY admin can do this
        match.status = 'rejected';
        match.validated_at = new Date();
        match.validated_by = req.user.id;
        match.is_active = false; // Keep inactive - users will never see this match
        if (reason) {
            match.validation_notes = reason;
        }
        await match.save();

        // Notifier les deux utilisateurs
        await Notification.create({
            user_id: match.user1,
            type: 'match_rejected',
            title: 'Match rejeté',
            message: `Votre demande de match a été rejetée. ${reason ? `Raison: ${reason}` : ''}`
        });

        await Notification.create({
            user_id: match.user2,
            type: 'match_rejected',
            title: 'Match rejeté',
            message: `Votre demande de match a été rejetée. ${reason ? `Raison: ${reason}` : ''}`
        });

        await logActivity(req.user.id, 'match_rejected', 'match', id, req);

        res.json({ message: 'Match rejeté' });
    } catch (error) {
        console.error('Reject match error:', error);
        res.status(500).json({ message: 'Erreur lors du rejet' });
    }
});

// ── Historique des paiements (admin) ──────────────────────────────────────
router.get('/payments', async (req, res) => {
    try {
        const { limit = 50, offset = 0, status, search } = req.query;

        const query = {};
        if (status && status !== 'all') query.status = status;

        let payments = await Payment.find(query)
            .populate('user_id', 'first_name last_name email')
            .sort({ createdAt: -1 })
            .limit(parseInt(limit))
            .skip(parseInt(offset));

        // Filtre par nom/email si search
        if (search) {
            const s = search.toLowerCase();
            payments = payments.filter(p => {
                const u = p.user_id;
                if (!u) return false;
                return (
                    (u.email || '').toLowerCase().includes(s) ||
                    (u.first_name || '').toLowerCase().includes(s) ||
                    (u.last_name || '').toLowerCase().includes(s)
                );
            });
        }

        const total = await Payment.countDocuments(query);

        // Statistiques globales
        const totalRevenue = await Payment.aggregate([
            { $match: { status: 'succeeded' } },
            { $group: { _id: null, total: { $sum: '$amount' } } }
        ]);
        const pendingCount  = await Payment.countDocuments({ status: 'pending' });
        const failedCount   = await Payment.countDocuments({ status: 'failed' });
        const succeededCount = await Payment.countDocuments({ status: 'succeeded' });

        res.json({
            payments,
            total,
            stats: {
                totalRevenue: totalRevenue[0]?.total || 0,
                pendingCount,
                failedCount,
                succeededCount,
            }
        });
    } catch (error) {
        console.error('Get admin payments error:', error);
        res.status(500).json({ message: 'Erreur lors de la récupération des paiements' });
    }
});

// ── Historique des abonnements (admin) ────────────────────────────────────
router.get('/subscriptions', async (req, res) => {
    try {
        const { limit = 50, offset = 0, status, plan_type, search } = req.query;

        const query = {};
        if (status && status !== 'all') query.status = status;
        if (plan_type && plan_type !== 'all') query.plan_type = plan_type;

        let subscriptions = await Subscription.find(query)
            .populate('user_id', 'first_name last_name email')
            .sort({ createdAt: -1 })
            .limit(parseInt(limit))
            .skip(parseInt(offset));

        if (search) {
            const s = search.toLowerCase();
            subscriptions = subscriptions.filter(sub => {
                const u = sub.user_id;
                if (!u) return false;
                return (
                    (u.email || '').toLowerCase().includes(s) ||
                    (u.first_name || '').toLowerCase().includes(s) ||
                    (u.last_name || '').toLowerCase().includes(s)
                );
            });
        }

        const total = await Subscription.countDocuments(query);
        const activeCount  = await Subscription.countDocuments({ status: 'active' });
        const premiumCount = await Subscription.countDocuments({ status: 'active', plan_type: 'premium' });
        const goldCount    = await Subscription.countDocuments({ status: 'active', plan_type: 'gold' });

        res.json({
            subscriptions,
            total,
            stats: { activeCount, premiumCount, goldCount }
        });
    } catch (error) {
        console.error('Get admin subscriptions error:', error);
        res.status(500).json({ message: 'Erreur lors de la récupération des abonnements' });
    }
});

module.exports = router;
