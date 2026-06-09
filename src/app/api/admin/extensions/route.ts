import { NextResponse } from 'next/server';
import { adminDb, adminStorage } from '@/lib/firebase-admin';
import { CreateExtensionFormSchema } from '@/lib/schemas/extensions';
import { v4 as uuidv4 } from 'uuid';
import busboy from 'busboy';
import type { FileInfo } from 'busboy';
import type { Readable } from 'stream';

// Esta función es necesaria para parsear 'multipart/form-data' en Next.js Edge Functions
async function parseFormData(req: Request): Promise<{ fields: any, files: any[] }> {
    return new Promise((resolve, reject) => {
        const parser = busboy({ headers: Object.fromEntries(req.headers.entries()) });
        const fields: any = {};
        const files: any[] = [];
        const filePromises: Promise<void>[] = [];

        parser.on('field', (fieldname: string, val: string) => {
            fields[fieldname] = val;
        });

        parser.on('file', (fieldname: string, file: Readable, { filename, encoding, mimeType }: FileInfo) => {
            const fileBuffer: Buffer[] = [];
            const filePromise = new Promise<void>((resolveFile, rejectFile) => {
                file.on('data', (data: Buffer) => {
                    fileBuffer.push(data);
                });
                file.on('end', () => {
                    files.push({
                        fieldname,
                        buffer: Buffer.concat(fileBuffer),
                        filename,
                        encoding,
                        mimeType,
                    });
                    resolveFile();
                });
                file.on('error', rejectFile);
            });
            filePromises.push(filePromise);
        });

        parser.on('finish', async () => {
            try {
                await Promise.all(filePromises);
                resolve({ fields, files });
            } catch (error) {
                reject(error);
            }
        });

        parser.on('error', reject);

        req.blob().then(blob => {
          const reader = blob.stream().getReader();
          function push() {
            reader.read().then(({ done, value }) => {
              if (done) {
                parser.end();
                return;
              }
              parser.write(value);
              push();
            });
          }
          push();
        }).catch(reject);
    });
}


export async function POST(req: Request) {
    try {
        const { fields, files } = await parseFormData(req);

        // Validar campos de texto con Zod
        const validationResult = CreateExtensionFormSchema.safeParse(fields);
        if (!validationResult.success) {
            return NextResponse.json({ error: 'Datos del formulario inválidos', details: validationResult.error.flatten() }, { status: 400 });
        }
        const validatedData = validationResult.data;

        const bucket = adminStorage.bucket();
        let iconUrl = '';
        let packageUrl = '';

        const extensionId = uuidv4();

        for (const file of files) {
            const destination = `extensions/${extensionId}/${file.filename}`;
            const fileRef = bucket.file(destination);

            await fileRef.save(file.buffer, {
                metadata: { contentType: file.mimeType },
            });

            // Hacer el archivo público para obtener la URL
            await fileRef.makePublic();
            const publicUrl = fileRef.publicUrl();

            if (file.fieldname === 'icon') {
                iconUrl = publicUrl;
            } else if (file.fieldname === 'package') {
                packageUrl = publicUrl;
            }
        }
        
        if (!validatedData.isComingSoon && (!iconUrl || !packageUrl)) {
             return NextResponse.json({ error: 'El icono y el paquete son obligatorios.' }, { status: 400 });
        }
        
        if (!iconUrl && !validatedData.isComingSoon){
             return NextResponse.json({ error: 'El icono es obligatorio.' }, { status: 400 });
        }


        // Preparar datos para Firestore
        const extensionData = {
            ...validatedData,
            id: extensionId,
            benefits: validatedData.benefits ? validatedData.benefits.split(',').map(s => s.trim()) : [],
            compatibility: validatedData.compatibility ? validatedData.compatibility.split(',').map(s => s.trim()) : [],
            iconUrl,
            packageUrl,
            createdAt: new Date(),
            updatedAt: new Date(),
            active: true, // Por defecto, las nuevas extensiones están activas
        };
        
        // Guardar en Firestore
        const docRef = adminDb.collection('extensions_catalog').doc(extensionId);
        await docRef.set(extensionData);

        return NextResponse.json({ success: true, id: extensionId, data: extensionData });

    } catch (error: any) {
        console.error('Error al crear la extensión:', error);
        return NextResponse.json({ error: 'Error interno del servidor al crear la extensión.', details: error.message }, { status: 500 });
    }
}

export async function GET() {
    try {
        const snapshot = await adminDb.collection('extensions_catalog').get();
        const extensions = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        return NextResponse.json(extensions);
    } catch (error: any) {
        console.error('Error al obtener las extensiones:', error);
        return NextResponse.json({ error: 'Error interno del servidor al obtener las extensiones.', details: error.message }, { status: 500 });
    }
}

export async function DELETE(req: Request) {
    try {
        const { searchParams } = new URL(req.url);
        const id = searchParams.get('id');

        if (!id) {
            return NextResponse.json({ error: 'Falta el ID de la extensión.' }, { status: 400 });
        }

        await adminDb.collection('extensions_catalog').doc(id).delete();

        return NextResponse.json({ success: true, message: 'Extensión eliminada correctamente.' });

    } catch (error: any) {
        console.error('Error al eliminar la extensión:', error);
        return NextResponse.json({ error: 'Error interno del servidor al eliminar la extensión.', details: error.message }, { status: 500 });
    }
}

export async function PUT(req: Request) {
    try {
        const { searchParams } = new URL(req.url);
        const id = searchParams.get('id');

        if (!id) {
            return NextResponse.json({ error: 'Falta el ID de la extensión.' }, { status: 400 });
        }

        const { fields, files } = await parseFormData(req);

        // Validar campos de texto con Zod
        const validationResult = CreateExtensionFormSchema.safeParse(fields);
        if (!validationResult.success) {
            return NextResponse.json({ error: 'Datos del formulario inválidos', details: validationResult.error.flatten() }, { status: 400 });
        }
        const validatedData = validationResult.data;

        const bucket = adminStorage.bucket();
        let iconUrl = validatedData.iconUrl || '';
        let packageUrl = validatedData.packageUrl || '';

        for (const file of files) {
            const destination = `extensions/${id}/${file.filename}`;
            const fileRef = bucket.file(destination);

            await fileRef.save(file.buffer, {
                metadata: { contentType: file.mimeType },
            });

            // Hacer el archivo público para obtener la URL
            await fileRef.makePublic();
            const publicUrl = fileRef.publicUrl();

            if (file.fieldname === 'icon') {
                iconUrl = publicUrl;
            } else if (file.fieldname === 'package') {
                packageUrl = publicUrl;
            }
        }
        
        // Preparar datos para Firestore
        const extensionData = {
            ...validatedData,
            benefits: validatedData.benefits ? validatedData.benefits.split(',').map(s => s.trim()) : [],
            compatibility: validatedData.compatibility ? validatedData.compatibility.split(',').map(s => s.trim()) : [],
            iconUrl,
            packageUrl,
            updatedAt: new Date(),
        };
        
        // Guardar en Firestore
        const docRef = adminDb.collection('extensions_catalog').doc(id);
        await docRef.update(extensionData);

        return NextResponse.json({ success: true, id, data: extensionData });

    } catch (error: any) {
        console.error('Error al actualizar la extensión:', error);
        return NextResponse.json({ error: 'Error interno del servidor al actualizar la extensión.', details: error.message }, { status: 500 });
    }
}

