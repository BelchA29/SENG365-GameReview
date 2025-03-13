type User = {
    /**
     * User id as defined in database
     */
    id: number;
    /**
     * Required unique email entered by user when an account is created or edited
     */
    email: string;
    /**
     * Users first name entered when account is created or edited
     */
    first_name: string;
    /**
     * Users last name entered when account is created or edited
     */
    last_name: string;
    /**
     * Location of how to access the users image
     */
    image_file_name: string | null;
    /**
     * Hashed password entered by user when account is created
     */
    password: string;
    /**
     * author token created when the user logs in
     */
    auth_token: string | null;
}