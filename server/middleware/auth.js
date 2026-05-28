const jwt = require('jsonwebtoken');
const User = require('../models/User');

// ─── MIDDLEWARE D'AUTHENTIFICATION ───────────────────────────────────────────────
const authenticate = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({
                message: 'Token d\'authentification manquant',
                code: 'MISSING_TOKEN'
            });
        }

        const token = authHeader.split(' ')[1];

        if (!token) {
            return res.status(401).json({
                message: 'Token d\'authentification manquant',
                code: 'MISSING_TOKEN'
            });
        }

        const jwtSecret = process.env.JWT_SECRET;
        if (!jwtSecret) {
            console.error('❌ JWT_SECRET non défini dans les variables d\'environnement');
            return res.status(500).json({ message: 'Configuration serveur incomplète (JWT_SECRET)' });
        }

        try {
            const decoded = jwt.verify(token, jwtSecret);
            console.log('✅ Token vérifié pour userId:', decoded.userId);

            // Vérifier que l'utilisateur existe et est actif
            const user = await User.findById(decoded.userId).select('email role is_active is_super_admin');

            if (!user) {
                console.warn('⚠️ Utilisateur non trouvé:', decoded.userId);
                return res.status(401).json({ message: 'Utilisateur non trouvé', code: 'USER_NOT_FOUND' });
            }

            if (!user.is_active) {
                console.warn('⚠️ Compte désactivé:', user.email);
                return res.status(403).json({ message: 'Compte désactivé', code: 'ACCOUNT_DISABLED' });
            }

            req.user = {
                id: user._id.toString(),
                email: user.email,
                role: user.role,
                is_super_admin: user.is_super_admin || false
            };

            next();
        } catch (jwtError) {
            if (jwtError.name === 'TokenExpiredError') {
                console.warn('⚠️ Token expiré');
                return res.status(401).json({ message: 'Token expiré', code: 'TOKEN_EXPIRED' });
            }
            if (jwtError.name === 'JsonWebTokenError') {
                console.warn('⚠️ Token invalide:', jwtError.message);
                return res.status(401).json({ message: 'Token invalide', code: 'INVALID_TOKEN' });
            }
            throw jwtError;
        }

    } catch (error) {
        console.error('❌ Erreur d\'authentification:', error.message);
        return res.status(500).json({ message: 'Erreur d\'authentification' });
    }
};

// ─── VÉRIFICATION RÔLE ADMIN ─────────────────────────────────────────────────────
const requireAdmin = (req, res, next) => {
    if (req.user?.role !== 'admin') {
        return res.status(403).json({ message: 'Accès réservé aux administrateurs' });
    }
    next();
};

// ─── VÉRIFICATION SUPER ADMIN ────────────────────────────────────────────────────
const requireSuperAdmin = (req, res, next) => {
    if (!req.user?.is_super_admin) {
        return res.status(403).json({ message: 'Accès réservé aux super-administrateurs' });
    }
    next();
};

// ─── VÉRIFICATION RÔLE GUARDIAN ──────────────────────────────────────────────────
const requireGuardian = (req, res, next) => {
    if (req.user?.role !== 'guardian') {
        return res.status(403).json({ message: 'Accès réservé aux tuteurs' });
    }
    next();
};

// ─── VÉRIFICATION PLAN D'ABONNEMENT ──────────────────────────────────────────────
const PLAN_HIERARCHY = { free: 0, premium: 1, gold: 2 };

const requirePlan = (minPlan) => async (req, res, next) => {
    try {
        const user = await User.findById(req.user.id).select('subscription_status subscription_expires_at');
        const plan = user?.subscription_status || 'free';

        if (plan !== 'free' && user.subscription_expires_at && new Date() > user.subscription_expires_at) {
            return res.status(403).json({
                message: 'Votre abonnement a expiré. Renouvelez pour accéder à cette fonctionnalité.',
                code: 'SUBSCRIPTION_EXPIRED',
                required_plan: minPlan
            });
        }

        if ((PLAN_HIERARCHY[plan] ?? 0) < (PLAN_HIERARCHY[minPlan] ?? 0)) {
            return res.status(403).json({
                message: `Cette fonctionnalité nécessite un abonnement ${minPlan === 'premium' ? 'Premium ou Gold' : 'Gold'}.`,
                code: 'UPGRADE_REQUIRED',
                required_plan: minPlan
            });
        }

        next();
    } catch (error) {
        console.error('requirePlan error:', error.message);
        res.status(500).json({ message: 'Erreur lors de la vérification du plan' });
    }
};

module.exports = {
    authenticate,
    requireAdmin,
    requireSuperAdmin,
    requireGuardian,
    requirePlan
};
