const multer = require('multer');
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const cloudinary = require('../config/cloudinary');

const imageFilter = (req, file, cb) => {
    if (/jpeg|jpg|png|gif/.test(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error('Type de fichier non autorisé. Formats acceptés : jpg, png, gif'));
    }
};

const imageAndPdfFilter = (req, file, cb) => {
    if (/jpeg|jpg|png|gif|pdf/.test(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error('Type de fichier non autorisé. Formats acceptés : jpg, png, gif, pdf'));
    }
};

const makeStorage = (folder) =>
    new CloudinaryStorage({
        cloudinary,
        params: {
            folder: `stormconnex/${folder}`,
            allowed_formats: ['jpg', 'jpeg', 'png', 'gif'],
            transformation: [{ quality: 'auto', fetch_format: 'auto' }],
        },
    });

const makeDocStorage = (folder) =>
    new CloudinaryStorage({
        cloudinary,
        params: {
            folder: `stormconnex/${folder}`,
            allowed_formats: ['jpg', 'jpeg', 'png', 'pdf'],
            resource_type: 'auto',
        },
    });

const uploadProfilePicture = multer({
    storage: makeStorage('profile-pictures'),
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: imageFilter,
});

const uploadPhotos = multer({
    storage: makeStorage('photos'),
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: imageFilter,
});

const uploadIdDocument = multer({
    storage: makeDocStorage('id-documents'),
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: imageAndPdfFilter,
});

const uploadPostPhoto = multer({
    storage: makeStorage('posts'),
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: imageFilter,
});

const uploadMessageImage = multer({
    storage: makeStorage('messages'),
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: imageFilter,
});

module.exports = {
    uploadProfilePicture,
    uploadPhotos,
    uploadIdDocument,
    uploadPostPhoto,
    uploadMessageImage,
};
