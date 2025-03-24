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
    firstName: string;
    /**
     * Users last name entered when account is created or edited
     */
    lastName: string;
    /**
     * Location of how to access the users image
     */
    imageFilename: string | null;
    /**
     * Hashed password entered by user when account is created
     */
    password: string;
    /**
     * author token created when the user logs in
     */
    token: string | null;
}