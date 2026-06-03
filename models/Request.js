import mongoose from 'mongoose';

const RequestSchema = new mongoose.Schema({
  senderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  receiverId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  skillsProposed: {
    senderTeach: { type: String, required: true }, // What the sender will teach
    receiverTeach: { type: String, required: true }, // What the sender will learn (what receiver teaches)
  },
  message: {
    type: String,
    default: '',
  },
  status: {
    type: String,
    enum: ['Pending', 'Accepted', 'Rejected'],
    default: 'Pending',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const Request = mongoose.models.Request || mongoose.model('Request', RequestSchema);
export default Request;
export { RequestSchema };
