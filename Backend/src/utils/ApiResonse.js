class ApiResponse{
    constructor(message = "Success",data,statusCode){
        super(message)
        this.message = message
        this.data = data
        this.statusCode = statusCode
        this.success = statusCode < 400
    }
}

export default ApiResponse