require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { MongoClient } = require('mongodb');

const app = express();
const port = process.env.PORT || 3000;

// Middlewares
app.use(cors());
app.use(express.json());

// Variables de entorno
const uri = process.env.MONGO_URI;

if (!uri) {
    console.error("FATAL ERROR: MONGO_URI no está definido en el archivo .env");
    process.exit(1);
}

// Inicializar cliente de MongoDB
const client = new MongoClient(uri);
let db;

// Función para conectar a la base de datos
async function connectToDatabase() {
    try {
        await client.connect();
        // Nos conectamos a la base de datos específica "hungry_db"
        db = client.db('hungry_db');
        console.log('¡Conexión exitosa a la base de datos de HungryAnimal en MongoDB Atlas!');
    } catch (error) {
        console.error('Error conectando a la base de datos:', error);
        process.exit(1);
    }
}

async function startServer() {
    await connectToDatabase();

    // Iniciar el servidor solo cuando la base de datos esté lista
    app.listen(port, () => {
        console.log(`Servidor de HungryAnimal escuchando en el puerto ${port}`);
    });
}

startServer().catch((error) => {
    console.error('No se pudo iniciar el servidor:', error);
    process.exit(1);
});

// Ruta GET para obtener los productos
app.get('/api/productos', async (req, res) => {
    try {
        // Nos conectamos a la colección "products"
        const collection = db.collection('products');

        // Obtenemos todos los documentos
        const productos = await collection.find({}).toArray();

        // Los devolvemos en formato JSON
        res.json(productos);
    } catch (error) {
        console.error('Error al consultar los productos:', error);
        res.status(500).json({ error: 'Hubo un error al obtener los productos.' });
    }
});

// 1. INSERCIÓN (Create): Agregar un nuevo producto a HungryAnimal
app.post('/api/productos', async (req, res) => {
    try {
        const db = client.db('hungry_db');
        const nuevoProducto = {
            id: req.body.id, // lowerCamelCase según estándar
            nombre: req.body.nombre,
            precio: req.body.precio,
            stock: req.body.stock,
            especie: req.body.especie,
            categoria: req.body.categoria
        };
        const resultado = await db.collection('products').insertOne(nuevoProducto);
        res.status(201).json({ mensaje: "Producto creado con éxito", id: resultado.insertedId });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// 2. ACTUALIZACIÓN (Update): Cambiar nombre o stock de un producto
app.patch('/api/productos/:id', async (req, res) => {
    try {
        const db = client.db('hungry_db');
        const idBuscado = parseInt(req.params.id);

        // Usamos $set para actualizar solo los campos enviados
        const updateDoc = {
            $set: req.body
        };

        const resultado = await db.collection('products').updateOne({ id: idBuscado }, updateDoc);
        res.json({ mensaje: "Producto actualizado", cambios: resultado.modifiedCount });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// 3. ELIMINACIÓN (Delete): Borrar un producto por su ID
app.delete('/api/productos/:id', async (req, res) => {
    try {
        const db = client.db('hungry_db');
        const idParaBorrar = parseInt(req.params.id);

        const resultado = await db.collection('products').deleteOne({ id: idParaBorrar });
        res.json({ mensaje: "Producto eliminado correctamente" });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// RUTA DE LOGIN PARA USUARIOS: Verificar credenciales y devolver datos para el perfil

// Ruta POST para el login de usuarios 
app.post('/api/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ error: 'Por favor, proporciona email y contraseña.' });
        }

        const collection = db.collection('users');
        // Buscamos al usuario por su email
        const user = await collection.findOne({ email: email });

        if (!user || user.password !== password) {
            return res.status(401).json({ error: 'Credenciales incorrectas. Verifica tu email y contraseña.' });
        }

        // Si es correcto, devolvemos TODOS los datos necesarios para el perfil
        res.json({
            id: user.id,
            nombre: user.nombre,
            correo: user.email,
            mascota: user.mascota || 'Sin especificar',
            status: user.status || 'user'
        });
    } catch (error) {
        console.error('Error en el login:', error);
        res.status(500).json({ error: 'Hubo un error al procesar el login.' });
    }
});

// RUTA DE REGISTRO: Crea nuevos usuarios en la base de datos
app.post('/api/registro', async (req, res) => {
    const { nombre, apellido, mascota, correo, pass } = req.body;

    try {
        const db = client.db('hungry_db');
        const usersCollection = db.collection('users');

        // 1. Verificamos que el correo no esté registrado previamente
        const existe = await usersCollection.findOne({ email: correo });
        if (existe) {
            return res.status(400).json({ error: "Este correo electrónico ya está registrado." });
        }

        // 2. Creamos el objeto del nuevo usuario
        const nuevoUsuario = {
            id: Date.now(), // Generamos ID numérico para compatibilidad con las órdenes
            nombre: nombre,
            apellido: apellido,
            mascota: mascota,
            email: correo,
            password: pass,
            status: "user" // Por defecto, es un usuario normal
        };

        await usersCollection.insertOne(nuevoUsuario);

        // 3. Respondemos con éxito y devolvemos la misma estructura que en el login
        res.status(201).json({
            id: nuevoUsuario.id,
            nombre: nuevoUsuario.nombre,
            correo: nuevoUsuario.email,
            mascota: nuevoUsuario.mascota,
            status: nuevoUsuario.status
        });
    } catch (error) {
        console.error("Error en el registro:", error);
        res.status(500).json({ error: "Hubo un error interno al crear la cuenta." });
    }
});

// RUTA 1: Guardar una nueva compra (Se activa al dar "Pagar Ahora")
app.post('/api/ordenes', async (req, res) => {
    // Log para ver en la terminal de Render qué datos llegan exactamente desde el frontend
    console.log("Datos recibidos en /api/ordenes desde el frontend:", req.body);

    try {
        const db = client.db('hungry_db');
        const ordersCollection = db.collection('orders');
        const productsCollection = db.collection('products');

        // 1. Validación y casteo de datos a Números (Crucial para MongoDB)
        const usuarioId = Number(req.body.usuarioId);
        const total = Number(req.body.total);
        const productos = req.body.productos.map(prod => ({
            ...prod,
            id: Number(prod.id),
            cantidad: Number(prod.cantidad)
        }));

        const nuevaOrden = {
            usuarioId: usuarioId, // ID del usuario que compra validado
            productos: productos, // Array con los IDs y cantidades ya como números
            total: total,
            fecha: new Date()
        };

        // 2. Guardar la orden en la colección orders
        const resultado = await ordersCollection.insertOne(nuevaOrden);

        // 3. Lógica de Transacción: Actualizar el inventario en products
        for (const producto of productos) {
            await productsCollection.updateOne(
                { id: producto.id }, // Buscamos por el ID del producto
                { $inc: { stock: -producto.cantidad } } // El operador $inc con número negativo resta el valor
            );
        }

        res.status(201).json({ mensaje: "Compra realizada con éxito", id: resultado.insertedId });
    } catch (error) {
        console.error("Error crítico al procesar la orden:", error);
        res.status(500).json({
            mensaje: "Error interno del servidor al procesar el pago y actualizar el inventario.",
            detalle: error.message
        });
    }
});

// RUTA 2: Obtener historial para un usuario normal
app.get('/api/ordenes/:userId', async (req, res) => {
    try {
        const db = client.db('hungry_db');
        const ordersCollection = db.collection('orders');

        // Buscamos solo las compras de este usuario específico
        const historial = await ordersCollection.find({ usuarioId: parseInt(req.params.userId) }).toArray();
        res.json(historial);
    } catch (error) {
        res.status(500).json({ mensaje: "Error al obtener historial" });
    }
});


