"use client"
import React from 'react'
import {useState} from 'react'
import axios from 'axios'

const Upload = () => {

    const [file, setFile] = useState<File | null>(null)
    const [uploadMessage, setUploadMessage] = useState('')

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFile(e.target.files?.[0] ?? null); // this means that if the file is not selected then set it to null and the  ?. means in typescript that if the file is not selected then it will not throw an error and will return undefined instead of throwing an error.
    }

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault(); // this prevents the default behavior of the form submission which is to reload the page and instead we will handle the submission using javascript, in other words when when the page reloads the file will be lost and we will not be able to upload it to the server.by the measn 

        if (!file) return // if the file is not selected then return and do not submit the form

        const formData = new FormData();
        formData.append('file' , file); // should match with the multer middleware in the backend which is upload.single('file') in the upload.route.ts file
        
        try {
            await axios.post("http://localhost:3001/api/upload" , formData ,{
                    headers : {
                        'Content-Type' : 'multipart/form-data'
                    }
                }
            );
            setUploadMessage('Upload completed.');
        } catch {
            setUploadMessage('Upload failed.');
        }
    
    }
  return (
    <div>
        <form onSubmit={handleSubmit}>
             <input type="file" onChange={handleChange} />{/* // why to wrap this in a form tag? because we want to submit the file to the server using a POST request. The form tag allows us to specify the action and method for the request, and also provides a way to include additional data (such as metadata) along with the file. */}
            <button type="submit">Upload</button>
            {uploadMessage && <p role="status">{uploadMessage}</p>}
        </form>
    </div>
  )
}

export default Upload
