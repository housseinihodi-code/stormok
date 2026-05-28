const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { authenticate } = require('../middleware/auth');
const Post = require('../models/Post');

const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadsDir),
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname);
        cb(null, `post_${Date.now()}_${Math.random().toString(36).slice(2)}${ext}`);
    }
});
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } });

// GET /api/posts — feed (opposite gender or all verified)
router.get('/', authenticate, async (req, res) => {
    try {
        const posts = await Post.find()
            .populate('user_id', 'first_name last_name profile_picture_url gender city is_verified')
            .sort({ createdAt: -1 })
            .limit(50);
        res.json({ posts });
    } catch (err) {
        res.status(500).json({ message: 'Erreur chargement des posts' });
    }
});

// GET /api/posts/user/:userId — posts d'un utilisateur
router.get('/user/:userId', authenticate, async (req, res) => {
    try {
        const posts = await Post.find({ user_id: req.params.userId })
            .populate('user_id', 'first_name last_name profile_picture_url')
            .sort({ createdAt: -1 });
        res.json({ posts });
    } catch (err) {
        res.status(500).json({ message: 'Erreur chargement des posts' });
    }
});

// POST /api/posts — create post with photo
router.post('/', authenticate, upload.single('photo'), async (req, res) => {
    try {
        if (!req.file) return res.status(400).json({ message: 'Photo requise' });
        const photoUrl = `/uploads/${req.file.filename}`;
        const post = await Post.create({
            user_id: req.user.id,
            photo_url: photoUrl,
            caption: req.body.caption || ''
        });
        const populated = await post.populate('user_id', 'first_name last_name profile_picture_url gender city');
        res.status(201).json({ post: populated });
    } catch (err) {
        res.status(500).json({ message: 'Erreur création du post' });
    }
});

// POST /api/posts/:id/like — toggle like
router.post('/:id/like', authenticate, async (req, res) => {
    try {
        const post = await Post.findById(req.params.id);
        if (!post) return res.status(404).json({ message: 'Post introuvable' });
        const uid = req.user.id;
        const idx = post.likes.findIndex(l => l.toString() === uid);
        if (idx === -1) post.likes.push(uid);
        else post.likes.splice(idx, 1);
        await post.save();
        res.json({ likes: post.likes.length, liked: idx === -1 });
    } catch (err) {
        res.status(500).json({ message: 'Erreur like' });
    }
});

// DELETE /api/posts/:id — delete own post
router.delete('/:id', authenticate, async (req, res) => {
    try {
        const post = await Post.findById(req.params.id);
        if (!post) return res.status(404).json({ message: 'Post introuvable' });
        if (post.user_id.toString() !== req.user.id) return res.status(403).json({ message: 'Non autorisé' });
        await post.deleteOne();
        res.json({ message: 'Post supprimé' });
    } catch (err) {
        res.status(500).json({ message: 'Erreur suppression' });
    }
});

module.exports = router;
