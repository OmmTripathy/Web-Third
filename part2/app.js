/*
HTTP methods
Method	    Purpose	                      Example
GET	        Read data	                  Get user information
POST	    Create or submit data	      Register a user
PUT	        Replace a resource	          Update profile
PATCH	    Partially update a resource	  Change username
DELETE	    Delete a resource	          Delete a post
*/


/*
HTTP status codes
Status	    Meaning                        Example
200      	OK	                           Successful GET
201	        Created	                       User successfully created
204	        No Content	                   Successful operation, no response body
400	        Bad Request	                   Invalid request data
401	        Unauthorized                   Missing or invalid authentication
403	        Forbidden	                   Not allowed to access resource
404	        Not Found	                   Resource doesn't exist
405	        Method Not Allowed	           Unsupported HTTP method
429	        Too Many Requests	           Rate limit exceeded
500	        Internal Server Error	       Server-side failure
502	        Bad Gateway	                   Invalid response from upstream server
503	        Service Unavailable	           Server temporarily unavailable
*/



async function getUser() {
    try {
        const response = await fetch("https://jsonplaceholder.typicode.com/users/1");

        console.log("Status:", response.status);

        const data = await response.json();

        console.log("User Data:", data);
    } 
    catch (error) 
    {
        console.log("Error:", error.message);
    }
}

getUser();



async function createPost() {
    try {
        const response = await fetch(
            "https://jsonplaceholder.typicode.com/posts",
            {
                method: "POST",

                headers: 
                {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify
                ({
                    title: "Learning Internet",
                    body: "Understanding HTTP using JavaScript",
                    userId: 1
                })
            }
        );

        const data = await response.json();

        console.log("Status:", response.status);
        console.log("Response:", data);
    }
    catch (error) 
    {
        console.log("Error:", error.message);
    }
}

createPost();



/*
1. fetch()
fetch("https://jsonplaceholder.typicode.com/users/1");


Sends an HTTP request to the specified URL.

2. await
const response = await fetch(url);


Waits for the request to complete before continuing this function.

The network request is asynchronous, so JavaScript doesn't need to block the entire program while waiting.

3. response.status
console.log(response.status);


Returns the HTTP status code, such as 200.

4. response.json()
const data = await response.json();


Reads the response body and parses JSON into a JavaScript object.

5. try...catch

Handles errors such as connection failures or JSON parsing problems.

Also remember: fetch() generally does not throw an exception for HTTP errors like 404 or 500. You must check response.ok or response.status yourself.
*/