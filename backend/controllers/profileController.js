import supabase from "../main_server.js"

const add_doc = async (req, res) => {
    const { userId } = req.body;
    const file = req.file;

    console.log("userID", userId);

    const { data: uploadedDocument, error: docError } = await supabase.storage
        .from("User_Docs")
        .upload(`${userId}/${file.originalname}`, file.buffer, {
            contentType: file.mimetype,
        });

    if (docError) {
        console.log("Doc Error");
        console.log(docError.message);
        return res.status(404).json({ docError: docError.message });
    }

    console.log(uploadedDocument);

    const { data: userData, error: userError } = await supabase.from("Patient_Profile").select("docs").eq("id", userId).single();

    console.log(userData);

    const updatedDocs = [...userData.docs, { type: file.mimetype, path: uploadedDocument.path }];

    await supabase.from("Patient_Profile").update({ docs: updatedDocs }).eq("id", userId);

}

const fetch_doc = async (req, res) => {
    const { userID } = req.body;

    console.log(userID);

    const { data: paths, error: path_error } = await supabase.from("Patient_Profile").select("docs").eq("id", userID).single();

    if (path_error) {
        return res.json(path_error.message);
    }

    console.log(paths);
    let docs = [];
    for (let path of paths.docs) {
        console.log(path.path);
        const { data: urlData, error: signedError } = await supabase
            .storage
            .from("User_Docs")
            .createSignedUrl(path.path, 60 * 60);

        if (signedError) console.error("Signed URL error:", signedError);
        else docs.push(urlData.signedUrl);
    }


    console.log(docs);
    res.json(docs);
}

export { add_doc, fetch_doc }